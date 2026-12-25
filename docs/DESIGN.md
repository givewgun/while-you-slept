# While You Slept: design

You are a god, and you are asleep. The world is what you are dreaming.

## Pillars
1. **Your body is the physics.** Oceans are drool. Meteors are biscuit crumbs in the bed. Storms are snoring. The people of the world notice, and build religions out of it, and get it wrong.
2. **Simulated, not scripted.** Species, languages, borders, faiths and grudges come from the simulation. Prose is written from state.
3. **Everything has a because.** Each event stores its cause, so any line of history can be asked "why?" until it reaches either geology or you.
4. **It carries on without you.** Close the tab and time still passes. Come back to a chronicle of what happened while you slept.
5. **They can find out.** Lucidity rises each time you meddle. At 100 the dream knows it is one, and knocks.

## Shape of a night
bedtime snack (world modifiers) -> bare rock -> drool -> itch (life) -> evolution -> first word -> peoples -> machines -> orbit -> the Knock -> wake, or roll over -> residue carries to the next night

## Code
- `src/` headless-safe simulation except `src/ui/`
- One seeded RNG whose state is saved, so a save resumes exactly
- `geo` (static, regenerated from seed) is separate from `w` (saved, mutable)
- `tools/build.mjs` bundles to one self-contained `play.html`

## Look
The planet is the iris of a sleeping eye. The interface is written on the eyelids. Blinks are scene changes. The lids open wider as lucidity rises.
