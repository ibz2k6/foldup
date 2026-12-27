// Runs every check on index.html in a real browser: node tests/run.js
// Needs Playwright (npm i -D playwright && npx playwright install chromium)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const NAMES=require('./names.js');
const FROZEN='1ea403e18a56d9c1'; // fingerprint of the 400 written-down days. Adding days to the end is fine, changing one is not
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),cut=html.lastIndexOf('boot();\n}</script>');
// the game keeps its parts private, so the tests open a copy that shares them
const page0=html.slice(0,cut)+'window.T={RULES,rate,room,find,valid,CATS,cdeck,norm,look,daily,day,uniq,PLAN,rank,getS:()=>S};\n'+html.slice(cut);
const URL='http://foldup.test/';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'  ok  ':' FAIL '} ${name}${!pass&&more?': '+more:''}`)};
const DAY=864e5,START=Date.UTC(2026,11,20,12),noon=d=>START+(d-1)*DAY;
(async()=>{
const b=await chromium.launch();
async function open({at=noon(10),save={},hash='',block=false,stuck=false,count=false,gpc=false,host=URL}={}){
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Europe/London'}),p=await c.newPage();p.errs=[];p.sent=[];
 const page1=count?page0.replace("const STATS='","const STATS='testcode'||'"):page0;p.on('pageerror',e=>p.errs.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith('https://testcode.goatcounter.com/count')?(p.sent.push(new (require('url').URL)(r.request().url()).searchParams.get('p')),r.fulfill({contentType:'image/gif',body:''})):r.request().url().split('#')[0]===host?r.fulfill({contentType:'text/html',body:stuck?page1.replace('location.reload(),true','true'):page1}):r.abort());
 if(count)await p.addInitScript(g=>{Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false});if(g)Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true})},gpc); // the game never counts test browsers
 await p.clock.install({time:at});
 await p.addInitScript(([s,block])=>{if(block){const no=()=>{throw new DOMException('blocked','SecurityError')};Object.defineProperty(window,'localStorage',{get:no});return}
  if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');for(const k in s)localStorage.setItem('smidge-'+k,typeof s[k]==='string'?s[k]:JSON.stringify(s[k]))}},[{learned:true,...save},block]);
 await p.goto(host+hash);await p.clock.runFor(600);return p}
const click=(p,q)=>p.locator(q).dispatchEvent('click'),mode=p=>p.evaluate(()=>T.getS().mode),text=(p,q)=>p.textContent(q),shown=(p,q)=>p.locator(q).isVisible();
const saved=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem('smidge-'+k)),k);
const type=async(p,w)=>{await p.fill('#inp',w);await p.press('#inp','Enter')};
// answers that fit the level being played
const answers=p=>p.evaluate(()=>{const S=T.getS(),L=S.lv[S.li],d=T.cdeck(L.c),a=d.it.get(L.a),z=d.it.get(L.z),m=T.uniq(d).filter(x=>x.g>a.g&&x.g<z.g&&(L.u<0||T.RULES[L.u].ok(x.n.toLowerCase().replace(/[^a-z]/g,''),'',[])));return Array.from({length:4},(_,i)=>m[Math.floor((i+.5)*m.length/4)].n)});
async function level(p,words){await click(p,'#ready');await p.clock.runFor(8300);for(const w of words||await answers(p))await type(p,w)}
async function finishLevel(p){if(await mode(p)==='intro')await p.clock.runFor(8300);await p.clock.fastForward(150000);await p.clock.runFor(300);if(await mode(p)==='gap')await click(p,'#gonext')}
async function whole(p){await click(p,'#start');let took=0;for(let i=0;i<5;i++){await level(p);took+=await p.evaluate(()=>T.getS().res[T.getS().li].chain.length);await finishLevel(p)}return took}

const p=await open();
// ---- the word lists and the schedule
const lists=await p.evaluate(NAMES=>{const o={};
 o.plan=T.PLAN.slice(0,400).join('\n');o.days=T.PLAN.length;
 o.weak=[];T.PLAN.forEach((_,i)=>T.daily(i+1).forEach((L,k)=>{const d=T.cdeck(L.c),a=d.it.get(L.a),z=d.it.get(L.z);if(!a||!z||a.g>=z.g||T.room(L.c,a,z,L.u)<8)o.weak.push(`day ${i+1} level ${k+1} ${L.a} > ${L.z}`)}));
 o.refused=[];for(const[t,ws]of Object.entries(NAMES)){const i=T.CATS.findIndex(c=>c.t===t);for(const w of ws.split(','))if(!T.look(w,T.cdeck(i)))o.refused.push(`${t}: ${w}`)}
 o.rare=[];T.CATS.forEach((c,i)=>{const s=new Set,d=T.cdeck(i);let r=0;for(const x of d.it.values())if(!s.has(x.a)){s.add(x.a);r+=x.r?1:0}if(r/s.size>1/3)o.rare.push(c.t+' '+Math.round(r/s.size*100)+'%')});
 // the same dog, animal or invention must have one value wherever it turns up
 const I=t=>T.CATS.findIndex(c=>c.t===t);o.clash=[];
 for(const[x,y,skip]of[['Dog breeds by weight','Anything by weight'],['Animals by lifespan','How long things last',['turkey']],['Inventions by year','Anything by year'],['Brands by year founded','Anything by year'],['Animals by weight','Anything by weight'],['Animals by top speed','Vehicles by top speed']]){
  const dx=T.cdeck(I(x)),dy=T.cdeck(I(y));for(const[k,v]of dx.it){const w=dy.it.get(k);if(w&&!skip?.includes(k)&&Math.abs(w.g/v.g-1)>(x.includes('year')?0:.021))o.clash.push(`${k}: ${v.g} in ${x}, ${w.g} in ${y}`)}}
 const same=(i,...n)=>new Set(n.map(w=>T.look(w,T.cdeck(i))?.g)).size===1;o.river=same(I('Rivers by length'),'thames','river thames','the thames','thames river','River Thames');
 const an=T.cdeck(I('Animals by weight')),sp=T.cdeck(I('Animals by top speed'));o.not=['three year old','child','dust mite'].filter(w=>an.it.has(w)&&an.it.get(w).g>1);if(sp.it.get('blackbird')?.g>500)o.not.push('blackbird');
 return o},NAMES);
const hash=crypto.createHash('sha256').update(lists.plan).digest('hex').slice(0,16);
ok('the 400 written-down puzzles have not changed',hash===FROZEN,'fingerprint is now '+hash);
const today=Math.round((Date.now()-START)/DAY)+1;ok(`at least 60 written-down days are left (${lists.days-today})`,lists.days-today>=60,'add more days to PLAN');
ok('every written-down level can be played',!lists.weak.length,lists.weak.slice(0,8).join('; '));
ok('common answers are all accepted',!lists.refused.length,lists.refused.length+' refused: '+lists.refused.join('; '));
ok('no category calls more than a third of its answers rare',!lists.rare.length,lists.rare.join(', '));
ok('the same thing has the same value in every category',!lists.clash.length,lists.clash.length+': '+lists.clash.slice(0,12).join('; '));
ok('rivers work with or without the word river',lists.river);
ok('things that are not animals are not in the animal lists',!lists.not.length,lists.not.join(', '));

// ---- scoring
const sc=await p.evaluate(()=>{const S=T.getS(),L=S.lv.findIndex(l=>l.mode==='climb'),Q=S.lv.findIndex(l=>l.mode==='quick'),d=i=>T.cdeck(S.lv[i].c),o={};
 S.li=L;const a=d(L).it.get(S.lv[L].a),z=d(L).it.get(S.lv[L].z),lin=T.CATS[S.lv[L].c].lin,at=f=>lin?a.g+f*(z.g-a.g):a.g*(z.g/a.g)**f,x=(f,r)=>({g:at(f),r});
 o.climb=[.02,.06,.15,.5].map(f=>T.rate(x(f),a)[0]).join();o.tie=T.rate({g:a.g},a)[0];o.rare=T.rate(x(.5,true),a)[0];
 S.li=Q;const a2=d(Q).it.get(S.lv[Q].a),z2=d(Q).it.get(S.lv[Q].z),l2=T.CATS[S.lv[Q].c].lin,y=f=>({g:l2?a2.g+f*(z2.g-a2.g):a2.g*(z2.g/a2.g)**f});
 o.quick=[.02,.5,.98].map(f=>T.rate(y(f),a2)[0]).join();S.li=0;return o});
ok('climb steps score 5, 3, 2 and 1',sc.climb==='5,3,2,1',sc.climb);ok('an equal climb answer scores 1',sc.tie===1,String(sc.tie));ok('a rare answer adds 2',sc.rare===3,String(sc.rare));ok('in between answers score 3 near an edge and 2 elsewhere',sc.quick==='3,2,3',sc.quick);

// ---- playing, saving and coming back
await Promise.all([
(async()=>{const p=await open({save:{streak:{day:9,n:9},hist:{8:60,9:75}}});const took=await whole(p),t=await p.evaluate(()=>T.getS().res.flatMap(r=>r.chain).reduce((s,x)=>s+x.p,0));
 ok('a full daily game can be played',took>=16&&await mode(p)==='done',took+' of 20 answers accepted');const s=await saved(p,'streak'),h=await saved(p,'hist');ok('the streak goes up by one',s.n===10&&s.day===10,JSON.stringify(s));ok('earlier scores are kept and today is added',h[8]===60&&h[9]===75&&h[10]===t,JSON.stringify(h));
 ok('the mode is kept with the score',(await saved(p,'modes'))?.[10]==='normal');
 await click(p,'#again');for(let i=0;i<5;i++){await click(p,'#ready');await p.clock.runFor(8300);await finishLevel(p)}ok('a replay does not change the score',(await saved(p,'hist'))[10]===t);
 await p.reload();await p.clock.runFor(600);ok("today's result is still there after a refresh",(await text(p,'#start'))==="See today's result");await click(p,'#start');ok('and opens with the same points',(await text(p,'#res')).startsWith(t+' '));ok('no errors in the full game',!p.errs.length,p.errs.join('; '))})(),
(async()=>{const p=await open();await click(p,'#start');await level(p);const n=await p.evaluate(()=>T.getS().res[0].chain.length);await p.reload();await p.clock.runFor(300);
 ok('a refresh in the middle of a level carries on',await mode(p)==='game'&&await p.evaluate(()=>T.getS().res[0].chain.length)===n,await mode(p))})(),
(async()=>{// a game saved by the version before these tests, half way through
 const lv=await p.evaluate(()=>T.daily(10)),res=lv.map(()=>({chain:[],unk:[]}));res[0].chain.push({n:'x',g:1,a:['x'],p:2,lab:'Got it',k:4,r:0});
 const q=await open({save:{'v2-10':{v:2,lv,li:1,mode:'gap',res,end:0,hard:false,easy:false}}});ok('a game saved by the last version still opens',(await q.evaluate(()=>T.getS().li))===1&&!q.errs.length,q.errs.join())})(),
(async()=>{const lv=await p.evaluate(()=>T.daily(10)),res=lv.map(()=>({chain:[],unk:[]})),mk=o=>({v:2,lv,li:0,mode:'brief',res,end:0,...o});const lost=lv.map((l,i)=>i?l:{...l,a:'no such word'});
 for(const[t,sv]of[['a missing word',mk({lv:lost})],['no answers',mk({res:null})],['a level that does not exist',mk({li:9})],['broken text','{oops'],['nothing in it',{}]]){const q=await open({save:{'v2-10':sv}});await click(q,'#start');await level(q,[]);ok(`a damaged save (${t}) starts afresh`,await mode(q)==='game'&&!q.errs.length,q.errs.join())}})(),
(async()=>{for(const[t,s,n]of[['one missed day is forgiven',{day:8,n:7},8],['a second miss in the same week is not',{day:8,n:7,f:6},1],['two missed days end it',{day:7,n:7},1]]){const q=await open({save:{streak:s}});await whole(q);const r=await saved(q,'streak');ok('streak: '+t,r.n===n,JSON.stringify(r))}})(),
(async()=>{const q=await open({save:{diff:'"easy"',hist:{8:60,9:200},modes:{9:'easy'}}});const e=await text(q,'#best');await click(q,'#hard');await click(q,'#hard');const n=await text(q,'#best');ok('best day is kept apart for each mode',e.includes('on easy: 200')&&n.includes('60')&&!n.includes('200'),e+' | '+n)})(),
(async()=>{const q=await open({at:Date.UTC(2026,11,29,23,58)});ok('before midnight it is day 10',(await text(q,'#pair')).endsWith(' 10'));await Promise.all([q.waitForNavigation(),q.clock.fastForward(200000)]);await q.clock.runFor(600);ok('a tab left open past midnight moves to the new puzzle',(await text(q,'#pair')).endsWith(' 11'),await text(q,'#pair'))})(),
(async()=>{const q=await open({at:Date.UTC(2026,11,29,23,58),stuck:true});await q.clock.fastForward(200000);await q.clock.runFor(30000);await click(q,'#start');ok('if the page cannot reload after midnight, Start still works',await mode(q)==='brief',await mode(q))})(),
(async()=>{const q=await open({at:Date.UTC(2026,11,29,23,58)});await click(q,'#start');await level(q);await q.clock.fastForward(180000);await q.clock.runFor(300);while(await mode(q)!=='done'){if(await mode(q)==='gap')await click(q,'#gonext');await click(q,'#ready');await q.clock.runFor(8300);await q.clock.fastForward(150000);await q.clock.runFor(300)}
 const s=await saved(q,'streak');ok('a game that runs past midnight counts for the day it began',s.day===10&&(await saved(q,'hist'))[10]!==undefined,JSON.stringify(s));await Promise.all([q.waitForNavigation(),click(q,'#home')]);await q.clock.runFor(600);ok('and Home then shows the new day',(await text(q,'#pair')).endsWith(' 11'))})(),
(async()=>{const q=await open({block:true});ok('blocked saving shows a warning',await shown(q,'#nosave'));if(await mode(q)==='idle')await click(q,'#start');if(await mode(q)==='learn')await click(q,'#lskip');for(let i=0;i<5;i++){await level(q,[]);await finishLevel(q)}ok('and the game can still be finished',await mode(q)==='done'&&!q.errs.length,q.errs.join());await click(q,'#home');ok("and remembers today's result until it closes",(await text(q,'#start'))==="See today's result")
 const r=await open();ok('no warning when saving works',!await shown(r,'#nosave'))})(),
(async()=>{const q=await open({hash:'#beat-10-80'});ok('a friend link shows their score',(await text(q,'#dare')).includes('80 points'));await q.evaluate(()=>{location.hash='#beat-10-95-hard'});await q.waitForTimeout(50);await q.clock.runFor(100);const t=await text(q,'#dare');ok("a second friend's link keeps both",t.includes('95 (hard) and 80'),t);
 await whole(q);const v=await text(q,'#versus');ok('the result compares you with both',/of 2 friends|all 2 friends/.test(v),v);await click(q,'#home');const d=await text(q,'#dare');ok('after playing, the banner no longer asks you to beat them',!d.includes('Can you beat'),d);
 const o=await open({save:{rival:{day:10,p:40,m:''}}});ok('a friend saved by the last version still shows',(await text(o,'#dare')).includes('40 points'));
 const y=await open({hash:'#beat-9-50'});ok("yesterday's link says it was an earlier puzzle",(await text(y,'#dare')).includes('no. 9'))})(),
(async()=>{const q=await open();await click(q,'#start');await level(q,[]);await finishLevel(q);await click(q,'#ready');const l=await text(q,'#modeline');ok('the climb wording allows a tie',l.includes("can't")&&!l.includes('must'),l);await q.clock.runFor(8300);
 const w=await q.evaluate(()=>{const S=T.getS(),L=S.lv[S.li],d=T.cdeck(L.c),a=d.it.get(L.a),z=d.it.get(L.z),m=T.uniq(d).filter(x=>x.g>a.g&&x.g<z.g),i=m.findIndex((x,i)=>m[i+1]?.g===x.g);return i<0?null:[m[i].n,m[i+1].n]});
 if(w){for(const x of w)await type(q,x);const c=await q.evaluate(()=>T.getS().res[T.getS().li].chain.map(x=>[x.n,x.p,x.lab]));ok('a typed tie is accepted for 1 point',c.length===2&&c[1][1]===1,JSON.stringify(c))}})()
]);

// ---- visitor counting
const SITE='https://foldup.test/',games=(...d)=>Object.fromEntries(d.map(n=>['v2-'+n,{v:2}]));
const sent=async p=>{await p.waitForTimeout(250);return p.sent}; // requests arrive a moment after the click that sends them
await Promise.all([
(async()=>{const q=await open({count:true,host:SITE,save:games(8,9)});ok('the counting notice is shown when counting is on',await shown(q,'#privacy')&&(await text(q,'#privacy')).includes('GoatCounter'));
 await click(q,'#start');await level(q,['zzqwxyplk','zzqwxyplk','someone@mail.test']);await finishLevel(q);for(let i=1;i<5;i++){await level(q,[]);await finishLevel(q)}
 const s=[...await sent(q)],one=n=>s.filter(x=>x===n).length===1;ok('a full game sends each step once',['/','start-daily','back-next-day','daily-level-1','daily-level-2','daily-level-3','daily-level-4','daily-level-5','daily-finished'].every(one),s.join(', '));
 ok('an unknown word is sent once',s.filter(x=>x.startsWith('word/')).join().endsWith('/zzqwxyplk'),s.filter(x=>x.startsWith('word/')).join());ok('anything like an email address is never sent',!s.some(x=>/someone|mail/.test(x)));
 const n=s.length;await click(q,'#home');await click(q,'#start');await click(q,'#again');await click(q,'#ready');ok('looking back or replaying does not count as another daily',!(await sent(q)).slice(n).some(x=>/daily|back|new/.test(x)),q.sent.slice(n).join())})(),
(async()=>{for(const[d,want]of[[[],'new-player'],[[9],'back-next-day'],[[5],'back-same-week'],[[1],'back-later']]){const q=await open({count:true,host:SITE,save:games(...d)});await click(q,'#start');const got=(await sent(q)).filter(x=>/^(new|back|visitor)/.test(x)).join();ok(`last game ${d.length?'on day '+d:'never'} counts as ${want}`,got===want,got)}})(),
(async()=>{const q=await open({count:true,host:SITE});await click(q,'#count-off');const n=(await sent(q)).length;await click(q,'#start');await level(q,['zzqwxyplk']);await q.reload();await q.clock.runFor(600);ok('nothing is sent after turning counting off, even after a refresh',(await sent(q)).length===n,q.sent.slice(n).join());
 const r=await open({count:true,host:SITE,save:{nocount:true}});ok('the choice is remembered and explained',!(await sent(r)).length&&(await text(r,'#cstate')).includes('off for you'));await click(r,'#count-off');await click(r,'#start');ok('and can be turned back on',(await sent(r)).includes('start-daily'))})(),
(async()=>{const q=await open({count:true,host:SITE,gpc:true});await click(q,'#start');ok('a browser that asks not to be tracked is not counted',!(await sent(q)).length)})(),
(async()=>{const q=await open({host:SITE});await click(q,'#start');ok('with no code, nothing is sent and no notice shows',!(await sent(q)).length&&!await shown(q,'#privacy'));const r=await open({count:true});await click(r,'#start');ok('a copy opened off the real site is not counted',!(await sent(r)).length)})(),
(async()=>{const q=await open({count:true,host:SITE,block:true});if(await mode(q)==='idle')await click(q,'#start');if(await mode(q)==='learn')await click(q,'#lskip');ok('players with blocked saving are not mistaken for new ones',(await sent(q)).includes('visitor-unknown')&&!q.sent.includes('new-player'),q.sent.join())})()
]);
await b.close();console.log(bad?`\n${bad} failed`:'\nAll passed');process.exit(bad?1:0)})();
