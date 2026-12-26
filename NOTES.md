# Working notes

Read this first if you are picking the work up.

## State
Playable from bare rock to waking up, and on to the next night. All of it is in the one file, `play.html`, which is committed so it can simply be opened.

## Where things are
- `src/sim.js` is the clock: ages, years, events, saving. `geo` is rebuilt from the seed, `w` is what gets saved.
- `src/life` genomes and ecology. `src/culture` languages, peoples, nations, faiths, technology. `src/god/powers.js` everything you can do.
- `src/story` the narrator. `lines.js` holds the pools of sentences, used through `sim.tell(pool, {...})`, which picks the least used one. `books.js` writes the books, `odd.js` the anomalies, `monsters.js`, `prayers.js`, `space.js`, `thoughts.js` (what a citizen is thinking).
- `src/ui/main.js` the interface. `globe.js` WebGL, `diorama.js` the close view, `walk.js` sleepwalking, `journal.js` the panel, `fx.js` what the powers look like, `lids.js` the eyelids, `nest.js` the dreams inside the dream (level 1 a citizen's, level 2 an animal's, level 3 a bedroom with a clock that tells the real time).
- `src/god/whisper.js` what you can put in somebody's dream, and what it does to history. `src/god/big.js` the five big dreams (cat, pillow, somebody, sock, everyone) and what the cat does afterwards, including the second cat (`w.cat2`, `yearOther`), which nobody invited; `src/god/outside.js` is the room leaking in (window width, sound off, offline, battery, hour, date; see `leak` in `main.js`). `src/ui/cat.js` draws the cat. `src/story/kin.js` is the one family you watch, and `src/ui/home.js` draws their house and trees (`tools/kin.mjs` tries both). `src/story/play.js` writes plays from a chain of causes and `src/ui/stage.js` puts them on (`tools/stage.mjs`); they never touch `sim.rng`, and `w.plays` keeps a play from being logged twice. `src/ui/doze.js` is the parade along the shut eyelid on the title screen; who is in it comes from `src/ui/herd.js`, written to `meta.herd` at each save and baked into `src/night.json` for the first visit (`tools/doze.mjs`). Finding everything through the telescope logs one `chart` event per world (`w.charted`). `src/ui/scope.js` is the telescope: your bedroom, seen past your eyelashes, with the real time on the clock and whatever is on the bedside table (`tools/scope.mjs`). `src/story/museum.js` picks the exhibits out of real events (`CARDS` by event type, `MUST` for the words an event needs before it fits its object) and `src/ui/museum.js` is the room (`tools/museum.mjs` goes round it). `src/ui/gift.js` is the Longest Night (20 December to 6 January by the player's clock, one present a season, kept in `meta.gift`; `tools/gift.mjs` opens it with a pretend date). `src/story/radio.js` decides what is on and `src/ui/radio.js` is the set (`tools/radio.mjs` listens to it; the forecast is read aloud only by a voice installed on the computer). `src/story/signs.js` and `src/ui/stars.js` are the shapes you draw in the sky (`tools/signs.mjs` tries it). `src/god/mine.js` and `src/ui/maker.js` are the animal you make up yourself (`tools/maker.mjs` tries it). `src/god/match.js` is the game two countries play (when it happens, what it does, and the physics, which know nothing about pictures); `src/ui/pitch.js` draws it and `tools/match.mjs` plays it. `src/ui/drift.js` is what happens when nobody touches it for 90 seconds. `src/ui/bedside.js` lists what can turn up on the bedside table (kept in `meta.table`, across nights). `src/god/trial.js` is the case against you (summons, charges from `w.acts`, pleas, verdict, `w.ban`, `w.hat`) and `src/ui/court.js` draws it; `node tools/trial.mjs` goes through one. `src/story/letters.js` is the post between two rulers, one letter per thing that passed between their nations. `src/story/anthem.js` writes a nation's anthem (words in its own language about real events, a tune inherited from the nation it left) and `sing` in `src/ui/audio.js` performs it. `src/ui/icon.js` paints how each faith pictures you (cave wall, altar, poster, by century). `src/story/film.js` keeps a frame of who held what (`w.film`, never more than 220) and `watch` in `main.js` plays it back over the globe. `src/story/paper.js` prints the local newspaper; add headlines under `HEAD` by event type. `src/ui/postcard.js` saves the near view as a picture. `src/ui/table.js` is the long table of the last big dream, and what the guests say; it plugs in where `nest.js` does (`app.nest`, with `table: 1`).
- `src/night.json` the dream that ships with the game. To make another: `TURN=51 NOTE="..." node tools/dream.mjs christmas 4600 cheese 1700 src/night.json`.

- `src/story/guest.js` packs a person into a link and takes one out again. Anybody can write a link, so `unpacked` measures everything in it (lengths, ranges, no markup, no addresses) before the world sees it; `test/guest.test.mjs` tries bad ones. `src/ui/door.js` is both sides of the door. `src/story/bedtime.js` holds the verses and `src/ui/picturebook.js` the cut-paper pictures, one per `back`. `src/story/call.js` and `src/ui/call.js` are the telephone. `src/story/words.js` is what you can say to a town in its own language: every word in `CONCEPTS` needs an entry in `THINGS` or `WAYS`, and a test checks it.

## Rules worth keeping
- Event text marks names as `{P12|Name}` so the interface can link them. `plain()` strips it.
- Every event has a cause id or null, and causes always come before effects. A test checks it.
- Only `sim.rng` or a `fork()` in the simulation, never `Math.random`, or saves stop resuming exactly.
- If all life dies the world goes back to waiting for an itch. If nobody starts thinking, `stir()` nudges the likeliest animal.

## Checks
- `npm test` (about 5 s; the files in `test/` run side by side), `node tools/soak.mjs from to ticks` (several ranges side by side), `tools/play.mjs`, `play2.mjs`, `play3.mjs` (each under a minute, through the real interface).
- `node tools/sweep.mjs` (about 25 s) leans over every place in eight worlds at three window sizes and reports drawing errors. `PAGE=` points it at another build.
- `node tools/monkey.mjs [seconds] [seed]` prods six pages at random and reports errors and dead ends.
- `node tools/polite.mjs` checks that a match waits for an open journal, that a world just opened leaves you alone, and that a replay can always be stopped.
- `play3` clears the knock that the shipped night opens with, otherwise its dialog covers everything.

## The hosted copy
https://while-you-slept.gun-k.workers.dev is a Cloudflare Worker called `while-you-slept` that has files and no code. Anybody with the address can open it; search engines are asked not to list it. Saves stay in the browser that made them, so a phone and a computer have separate nights.

To put a new build there: `npm run build`, `node tools/site.mjs`, `node tools/site.mjs list`. Send that list as `manifest` to `assets-upload-session` for the Worker, which answers with a one-hour upload token and the hashes it does not have yet. `UPLOAD=token node tools/site.mjs send <account id> <hashes>` sends them and prints a second token on the last one. PUT the Worker with that token in `assets.jwt`, and the same `config` as before: `html_handling: auto-trailing-slash`, `not_found_handling: none`, and `_headers` with `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer` for `/*`. Then `node tools/live.mjs <address>` plays it as a phone would, with and without a connection. Do not commit tokens.

Every check has been made in Chrome. Safari has not been tried. `tools/phone.mjs` covers what phones do to a page. `src/ui/bed.js` reads how the phone moves; `tools/bed.mjs` plays made-up movement to it, and no real phone has been tried yet, so the limits in `moved` and `turned` are guesses. `body.flat` is the layout for a phone on its side.

## Backlog
- Saves of old worlds are about 1.5 MB at year 3,600 and 6 MB at year 23,000, nearly all of it people. Saving still takes about 10 ms, so nothing has been done about it.
- Big dreams (72,000 Z for all five) are what late sleep is for. After that there is still a surplus.
- Run the browser checks five or six at a time at most. More than that and slow frames fail checks that are fine alone. Commit only when every exit code is 0.

## Screenshots
`node tools/shots.mjs tools/readme-shots.json` retakes the README pictures. The same tool takes any list of views.

## Left by the swarm, 26 Dec 2026
Merged: `swarm/editor`, `swarm/guide`, `swarm/cell`. Finished but not merged: `swarm/voyage` (expeditions with a logbook) and `swarm/town` (houses with the front off). Stopped half way, unreviewed: `swarm/music`, `swarm/bugs`, `swarm/newcomer`; each has commits and some loose files in `.swarm/<name>`. `.swarm/merge.sh <name>` starts a merge and `.swarm/css.mjs <name>` settles style.css.
- New narrator lines go at the end of a pool in `src/story/more.js`, because saves count lines by place. `node tools/read.mjs` shows what repeats.
- `src/story/guide.js` works out the field guide's facts, `src/ui/guide.js` draws it. `shown(g)` must list what `drawCreature` really draws.
- `src/god/cell.js` is the cell stage without a screen; `Soup` has its own dice and never touches the sim. `NEED` sets how long it lasts.
