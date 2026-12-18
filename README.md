# tidegate-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/myvivlos/tidegate-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/myvivlos/tidegate-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

TIDEGATE DUEL: THE NINTH LANTERN is an original two-player card duel at a drowned harbour gate. You are the Lampwright; across the table sits the Tidecaller. Each turn you play one card from a hand of five onto the gate line, the Tidecaller answers with one of its own, and the suits duel: Ember beats Reed, Reed chokes Tide, Tide quenches Ember, and Stone stands unmoved. The higher card burns the loser's light; first light to zero loses the duel. Read the Tidecaller's tell, count the cards it has left, spend your resin on a combo, and hold one lantern back for the last trick. Everything is plain static files, canvas-drawn cards and procedural WebAudio, with no network request of any kind.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand the game in (writes `out/dossier.json` beside a copy of `game/` and `screenshots/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
