// Reaction Time: 5 rounds, score = average reaction in milliseconds (lower is better).
(function () {
  "use strict";
  const ROUNDS = 5;
  const pad = document.getElementById("pad");
  const big = document.getElementById("big");
  const small = document.getElementById("small");
  const dots = document.getElementById("dots");
  const sr = document.getElementById("sr");
  let times = [], timer = null, goAt = 0;

  function set(state, bigText, smallText) {
    pad.dataset.state = state;
    big.textContent = bigText;
    small.textContent = smallText;
    dots.innerHTML = state === "idle" || state === "done" ? "" : Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < times.length ? "on" : ""}"></i>`).join("");
  }

  function arm() {
    set("wait", "Wait for green…", "Don't tap yet.");
    timer = setTimeout(() => {
      goAt = performance.now();
      set("go", "Tap!", "");
      sr.textContent = "Go";
    }, 1200 + Math.random() * 2300);
  }

  async function finish() {
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    const isBest = await Arcade.submitScore(avg);
    set("done", `${avg} ms`, `${isBest ? "Your best yet! " : `Your best is ${Arcade.getBest()} ms. `}Rounds: ${times.join(", ")} ms. Tap to play again.`);
    times = [];
  }

  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
  pad.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); press(); } });

  function press() {
    const s = pad.dataset.state;
    if (s === "wait") {
      clearTimeout(timer);
      set("early", "Too soon!", "Wait for green. Tap to try this round again.");
    } else if (s === "go") {
      const ms = Math.round(performance.now() - goAt);
      times.push(ms);
      if (times.length === ROUNDS) finish();
      else set("result", `${ms} ms`, `Round ${times.length} of ${ROUNDS}. Tap for the next one.`);
    } else {
      arm();
    }
  }

  Arcade.onPause(() => {
    if (pad.dataset.state === "wait" || pad.dataset.state === "go") {
      clearTimeout(timer);
      set("early", "Paused", "You left the game. Tap to redo this round.");
    }
  });

  set("idle", "Reaction Time", "Tap when the screen turns green. 5 rounds. Tap anywhere to start.");
})();
