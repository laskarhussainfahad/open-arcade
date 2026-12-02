<p align="center">
  <img src="docs/screenshot-home.png" alt="Open Arcade home page: a shelf of game cartridges for Hoops, Snake, Memory Match and Reaction Time, plus an empty 'Your game here' slot." width="100%">
</p>

<h1 align="center">Open Arcade</h1>

<p align="center"><b>Small games anyone can play, and anyone can add.</b></p>

<p align="center">
  <a href="https://open-arcade-ld15.vercel.app"><b>Play it live</b></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="CONTRIBUTING.md">Add a game</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#roadmap">Roadmap</a>
</p>

---

Open Arcade is a website of small browser games. There's nothing to download and no sign-up: you pick a game and play.

It's also built to grow. **Every game is one folder**, so adding a new one means copying a template, making something fun, and opening a pull request. You don't need to understand the rest of the site.

## Play

Open **[the arcade](https://open-arcade-ld15.vercel.app)**, pick a cartridge, play. Your best score for each game is saved on your device.

| Game | What it is |
| --- | --- |
| **Hoops** | Drag back, aim and shoot. 45 seconds to score as much as you can. Threes from behind the line, bonus points for a clean swish. |
| **Snake** | The classic. Arrow keys, WASD, swipes or on-screen buttons. |
| **Memory Match** | Find the 8 pairs in as few moves as you can. |
| **Reaction Time** | Wait for green, tap fast. Five rounds, average wins. |

<p align="center">
  <img src="docs/screenshot-hoops.png" alt="Hoops: aiming a shot with a dotted arc toward the basket." width="80%">
</p>

## Add your game

The short version:

```bash
cp -r games/_template games/my-game   # 1. copy the template
# 2. edit games/my-game/game.json and build your game
# 3. add "my-game" to games/games.json
python3 -m http.server                # 4. try it at http://localhost:8000
node scripts/check-games.mjs          # 5. check it
```

Then open a pull request. **[CONTRIBUTING.md](CONTRIBUTING.md)** has the full guide, the `game.json` fields and the house rules.

## How it works

Plain HTML, CSS and JavaScript. No framework, no build step, no backend.

```
index.html            the arcade page
assets/app.js         loads the games and runs the shelf and the player
assets/style.css
sdk/arcade.js         tiny helper every game loads: submitScore(), getBest(), onPause()
games/games.json      the list of game folders to show
games/<game>/         one folder per game: index.html, game.json, thumb.svg, ...
games/_template/      a working example to copy
scripts/check-games.mjs  checks every game; runs on each pull request
```

- The arcade reads `games/games.json`, loads each game's `game.json`, and draws a card from its `thumb.svg` and `color`.
- Clicking a card opens the game's own `index.html` in a frame at `#/play/<game>`, so games can't break each other or the arcade.
- When a round ends, the game calls `Arcade.submitScore(n)`. The SDK keeps the best score in the browser's local storage and tells the arcade to show it.

## Roadmap

Good places to start. Each one could be its own pull request:

- [ ] **More games.** Breakout, Flappy-style, 2048, Minesweeper, typing speed, a cricket batting game...
- [ ] **Sound effects** with a mute button in the arcade bar
- [ ] **Dark mode** for the arcade page
- [ ] **"Recently played"** row at the top of the shelf
- [ ] **Share your score** button that copies a link with your score
- [ ] **Fullscreen** button in the player bar
- [ ] **Game of the day** spotlight on the home page
- [ ] **Online leaderboards** (needs a small backend: a bigger project for later)

Want one? Open an issue or comment on an existing one so others know you're on it.

## Run it locally

```bash
git clone https://github.com/laskarhussainfahad/open-arcade.git
cd open-arcade
python3 -m http.server
```

Open http://localhost:8000. Any static file server works (`npx serve` too). Opening `index.html` directly from your file system won't work, because the browser blocks loading `game.json` files that way.

## License

[MIT](LICENSE). Each game keeps its author's credit in its `game.json`.
