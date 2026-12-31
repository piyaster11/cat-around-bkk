# Cat Around BKK

Yuzu, a golden British Shorthair, explores all of Bangkok in 3D in the browser. Walk the streets, jump, or fly over the city with a cape and a little jetpack, and visit the landmarks.

**Play: [piyaster11.github.io/cat-around-bkk](https://piyaster11.github.io/cat-around-bkk/)**

This is a non-commercial personal project. The city engine is a fork of [Fly around Bangkok](https://github.com/pk-code-pk/flyaroundbkk) by pk-code-pk and contributors.

![Yuzu over Bangkok](share.jpg)

## Run it

You need [Node](https://nodejs.org) 20.11 or newer.

```bash
git clone --depth 1 https://github.com/piyaster11/cat-around-bkk
```

```bash
cd cat-around-bkk
```

```bash
npm start
```

Then open http://localhost:8000.

## Play

- **Walk:** WASD or drag, Shift to run, Space to jump. The camera stays behind Yuzu and pulls in beside walls.
- **Fly:** F, C, or the Fly button. Mouse or drag steers, Space boosts, S dives, E lands on a roof.
- **Landmarks:** come close to collect one. The counter is in the corner. Landmark buttons travel there.

On a phone, use the on-screen Map, Fly/Walk, Run/Dive and Jump/Boost buttons. Portrait and landscape both work.

## Put it online

GitHub Pages serves the game at `/cat-around-bkk/`. A push to `main` builds `dist/` and deploys it. City files stay in this repository and load from the same Pages site.

```bash
npm install
```

```bash
npm run build
```

```bash
npm run check
```

```bash
npm run check:windows
```

The published site is about 250 MB, under the GitHub Pages 1 GB limit. Each file is well under 100 MB.

## What comes from where

The pipeline gives every city its real buildings, heights, roads, water and trees. The engine adds facades, traffic, people, boats, weather and light. What makes Bangkok look like Bangkok up close was modelled by hand on top; see `js/extras/bangkok`.

| folder | |
| --- | --- |
| `js/` | the engine; `js/city.js` says which city it is |
| `js/cat/` | Yuzu: model, walk, landmarks |
| `js/extras/` | the hand-made parts, a folder for each city |
| `pipeline/` | from open map data to `data/` |
| `data/` | the city, Bangkok here |
| `tools/` | server, packer and checks |

## Licence

The code is MIT. Keep `LICENSE`. **The data is not:** Bangkok's ground pictures are made from Maxar's Open Data and may not be used commercially, and the map data is © OpenStreetMap contributors under the ODbL. [DATA.md](DATA.md) lists it file by file. Keep the credits on the page.

The original project is [pk-code-pk/flyaroundbkk](https://github.com/pk-code-pk/flyaroundbkk). Shop names and adverts in the city are invented; well-known buildings carry their own names in plain lettering.
