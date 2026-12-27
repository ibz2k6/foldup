# Foldup

A daily word and estimation game. Five timed levels, each a secret category. Name things that fit between two limits, or climb higher with each answer.

Play: https://ibz2k6.github.io/foldup/

- `index.html`: the whole game, including its word lists
- `preview.png`: the picture shown when the link is shared
- `manifest.webmanifest` and `icon-*.png`: home screen install
- `reminder.ics`: the daily calendar reminder (7pm)
- `tests/`: checks to run before publishing any change

## Checking a change

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
node tests/run.js
```

It opens the game in a browser and checks the word lists, the schedule, scoring, saves, streaks, midnight and friend links.

## Changing the word lists

- Each line is `value: name/other spelling, ~rare name`. The first spelling is the one shown.
- `PLAN` holds the puzzles for days 1 to 400 (up to 23 January 2028), so editing a list never changes a puzzle people are playing. Add more days before it runs out: the tests fail when fewer than 60 are left.
- `EXTRA` holds more answers for the thin categories. They count when typed but are never used as limits.
- When a player reports a refused answer, add it to the list and to `tests/names.js`.

## Visitor counting

It is off until `STATS` in `index.html` has a code. To turn it on:

1. Make a free account at https://www.goatcounter.com. The code is the first part of your address there, so `mycode` for mycode.goatcounter.com. It is not a password.
2. In GoatCounter, open Settings, Data collection, and turn **Sessions** off. With it on, people on the same wifi with the same phone count as one visitor. The game already sends each event only once per device.
3. In the same place, leave **Individual pageviews** off, so only totals are kept.
4. Put the code in `STATS`. The notice and the off switch then appear at the bottom of the home page.
5. On your own devices, press "Turn counting off for me" so your games don't count.

| What you want to know | How to work it out |
| --- | --- |
| Do people come back tomorrow? | `back-next-day` today, divided by `start-daily` yesterday |
| Do people finish? | `daily-finished` divided by `start-daily` |
| Where do people stop? | the biggest drop from `daily-level-1` to `daily-level-5` |
| Do challenges work? | `challenge-opened` compared with `challenge-sent` |
| Which answers are missing? | everything starting `word/` |

The other events are `new-player`, `back-same-week`, `back-later`, `visitor-unknown` (saving is blocked), `examples-finished`, `examples-skipped`, `start-practice`, `start-replay` and `installed`. "New" means new to that browser. Someone who changes phone or clears their browser counts as new.

## Moving to your own address

Streaks and scores belong to the address, so everyone starts again after a move. Do it before promoting the game. Change `ibz2k6.github.io/foldup` in `index.html` (the tags at the top and `LINK`), `reminder.ics` and this file, and `id` in `manifest.webmanifest`.
