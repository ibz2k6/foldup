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

It is off by default. To turn it on, make a free code at https://www.goatcounter.com and put it in `STATS` in `index.html`. It then counts visits, levels played and words the game didn't know, and the page footer says so.
