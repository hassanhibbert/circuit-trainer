# Exercise art

Draws the exercise graphics in `client/src/assets/moves`. One posable figure, needs Chrome.

- `poses.js`: every move, its positions, captions, muscles and equipment
- `rig.js`: skeleton, works out elbows and knees from hand and foot positions
- `shaders.js`: body shape and equipment
- `render.js`: colors and camera

The app uses the flat style. `studio` and `line` are the other two I tried, they still work.

```bash
npm install
node sheet.mjs sheet.png flat 5 390 squat,push-up   # quick look at a few moves
node export.mjs                                     # render everything into out/flat
```

`export.mjs` also takes a list of moves, `node export.mjs flat squat,plank`.

To add a move:

1. copy a similar line in `poses.js` and check it with `sheet.mjs`. `ex(...)` is enough for a hold or a simple rep, use `play(...)` when it needs in-between positions
2. export, then copy its files from `out/flat` and `out/flat/small` to `client/src/assets/moves`
3. add it to `client/src/moves.json`, with every name it should match

In `moves.json`, `side` is the side the picture shows, the app flips it for the other one. For `play` moves, `order` is which position shows when, `pace` is the seconds for each, and a step's `shows` is the position next to it on the how-to page.
