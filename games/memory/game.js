// Memory Match: find the 8 pairs. Score = number of moves (fewer is better).
(function () {
  "use strict";
  const SYMBOLS = ["🍕", "🚀", "🎧", "🌵", "🐙", "🎲", "⚡", "🍩"];
  const grid = document.getElementById("grid");
  const movesEl = document.getElementById("moves");
  const pairsEl = document.getElementById("pairs");
  const msg = document.getElementById("msg");
  let cards, open, moves, pairs, lock;

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function newGame() {
    cards = shuffle([...SYMBOLS, ...SYMBOLS]);
    open = []; moves = 0; pairs = 0; lock = false;
    movesEl.textContent = "0"; pairsEl.textContent = "0";
    msg.textContent = "Flip two cards. Find all 8 pairs in as few moves as you can.";
    grid.innerHTML = cards.map((s, i) => `
      <li class="card" data-i="${i}">
        <button type="button" aria-label="Card ${i + 1}, face down">
          <span class="face back"></span><span class="face front" aria-hidden="true">${s}</span>
        </button>
      </li>`).join("");
  }

  grid.addEventListener("click", (e) => {
    const li = e.target.closest(".card");
    if (!li || lock || li.classList.contains("up") || li.classList.contains("done")) return;
    li.classList.add("up");
    li.querySelector("button").setAttribute("aria-label", `Card ${+li.dataset.i + 1}, ${cards[li.dataset.i]}`);
    open.push(li);
    if (open.length < 2) return;

    moves++;
    movesEl.textContent = moves;
    const [a, b] = open;
    if (cards[a.dataset.i] === cards[b.dataset.i]) {
      a.classList.add("done"); b.classList.add("done");
      open = [];
      pairs++;
      pairsEl.textContent = pairs;
      if (pairs === SYMBOLS.length) finish();
    } else {
      lock = true;
      setTimeout(() => {
        [a, b].forEach((c) => { c.classList.remove("up"); c.querySelector("button").setAttribute("aria-label", `Card ${+c.dataset.i + 1}, face down`); });
        open = []; lock = false;
      }, 750);
    }
  });

  async function finish() {
    const isBest = await Arcade.submitScore(moves);
    msg.textContent = isBest ? `All pairs in ${moves} moves. That's your best!` : `All pairs in ${moves} moves. Your best is ${Arcade.getBest()}.`;
  }

  document.getElementById("new").addEventListener("click", newGame);
  newGame();
})();
