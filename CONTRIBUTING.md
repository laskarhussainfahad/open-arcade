# Adding a game to Open Arcade

Thanks for wanting to add something. A game is just **one folder** with a web page in it. You don't need to install anything, learn a framework, or touch the rest of the site.

## The 5-minute version

1. **Fork** this repo and clone your fork.
2. **Copy the template:** duplicate `games/_template` and rename the copy to your game's name, in lowercase with dashes: `games/flappy-chai`.
3. **Fill in `game.json`** with your title, description, name and colour (see below).
4. **Build your game** in `index.html`, `game.js` and `style.css`. When a round ends, call `Arcade.submitScore(score)`.
5. **Add your folder name** to the list in `games/games.json`.
6. **Try it:** run `python3 -m http.server` (or `npx serve`) in the repo folder and open http://localhost:8000.
7. **Check it:** run `node scripts/check-games.mjs`. Fix anything it lists.
8. **Open a pull request.** The same check runs automatically, and once it's merged your game is live.

## What goes in the folder

```
games/your-game/
├── index.html   the game page (required)
├── game.json    title, author, colour and so on (required)
├── thumb.svg    the picture on the game's card, 320×200 (required)
├── game.js      your code (any file names you like)
└── style.css
```

Keep everything inside your folder. Images, sounds and fonts all go there too.

### game.json

```json
{
  "title": "Flappy Chai",
  "description": "Keep the cup in the air. One sentence, under 110 characters.",
  "author": { "name": "Priya", "github": "priya-codes" },
  "tags": ["Arcade", "Skill"],
  "color": "#FF8A3D",
  "controls": "Tap or press Space to flap.",
  "score": { "label": "points", "better": "higher" }
}
```

| Field | What it's for |
| --- | --- |
| `title` | The name on the card. |
| `description` | One sentence on the card. Under 110 characters. |
| `author` | Your name, and your GitHub username so the arcade can link to you. |
| `tags` | Up to 3 words people can filter by. Reuse existing ones where they fit: Sports, Skill, Classic, Arcade, Puzzle, Brain, Reflex, Quick. |
| `color` | Your card's label colour, as `#RRGGBB`. Pick something bright that the other cards don't use yet. |
| `controls` | One line under the game explaining how to play. |
| `score.label` | The unit shown next to scores: "points", "moves", "ms"... |
| `score.better` | `"higher"` if a bigger score is better, `"lower"` for times or move counts. |

### The arcade SDK

Load it in your `index.html`, before your own script:

```html
<script src="../../sdk/arcade.js"></script>
```

That gives you a global `Arcade` object:

| Call | What it does |
| --- | --- |
| `await Arcade.submitScore(n)` | Saves the player's best score and shows it above the game. Returns `true` if `n` is a new best. |
| `Arcade.getBest()` | The best score so far, or `null`. |
| `Arcade.onPause(fn)` | Calls `fn` when the player switches tabs, so you can pause timers. |

Scores are saved in the player's own browser. There are no accounts and no servers.

## House rules

These keep the arcade fast, safe and fun for everyone. The checker enforces the first four.

- **Everything stays in your folder.** No scripts loaded from other websites.
- **Under 2 MB** for the whole folder, and under 60 KB for `thumb.svg`.
- **Folder names** are lowercase words with dashes, like `space-dodge`.
- **Listed in `games/games.json`**, otherwise the arcade won't show it.
- **Works on phones.** The game runs inside a frame, so fill the window and support both touch and a mouse.
- **No ads, tracking, or collecting personal info.**
- **Family friendly.** No gore, hate, or adult content.
- **Your own work**, or properly licensed assets. Don't use characters, logos or music you don't have rights to. Credit assets in a comment.

## Not making a game? Help in other ways

- **Improve an existing game.** Bugs, sounds, difficulty levels, better phone controls.
- **Improve the arcade itself.** The hub lives in `index.html`, `assets/app.js` and `assets/style.css`. Ideas are in the README's roadmap.
- **Report a bug** or **suggest a game** using the issue templates.

Look for issues labelled `good first issue` if you're new to open source. Comment on one to claim it so two people don't build the same thing.

## Pull request checklist

- [ ] `node scripts/check-games.mjs` passes
- [ ] Tried it on a phone-sized screen (browser dev tools are fine)
- [ ] Calls `Arcade.submitScore()` when a round ends
- [ ] Doesn't change other people's game folders, unless that's the point of the PR

Be kind in reviews and discussions. Everyone here started somewhere.
