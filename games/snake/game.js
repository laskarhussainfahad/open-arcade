// Snake: classic grid snake. Score = how many berries you ate.
(function () {
  "use strict";
  const N = 20;                // grid is N x N
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const C = canvas.width / N;  // cell size in canvas pixels
  const scoreEl = document.getElementById("score");
  const overlay = document.getElementById("overlay");
  const ovTitle = document.getElementById("ov-title");
  const ovText = document.getElementById("ov-text");
  const ovBtn = document.getElementById("ov-btn");

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  let snake, dir, queue, food, eaten, timer, running = false;

  function reset() {
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    dir = DIRS.right;
    queue = [];
    eaten = 0;
    scoreEl.textContent = "0";
    placeFood();
  }

  function placeFood() {
    do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
    while (snake.some((s) => s.x === food.x && s.y === food.y));
  }

  function turn(name) {
    const d = DIRS[name];
    const lastDir = queue.length ? queue[queue.length - 1] : dir;
    if (!d || (d[0] === -lastDir[0] && d[1] === -lastDir[1]) || d === lastDir) return;
    if (queue.length < 3) queue.push(d);
  }

  function speed() { return Math.max(60, 140 - eaten * 3); }

  function tick() {
    if (queue.length) dir = queue.shift();
    const head = { x: snake[0].x + dir[0], y: snake[0].y + dir[1] };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N;
    const hitSelf = snake.slice(0, -1).some((s) => s.x === head.x && s.y === head.y);
    if (hitWall || hitSelf) return gameOver();
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      eaten++;
      scoreEl.textContent = eaten;
      placeFood();
    } else {
      snake.pop();
    }
    draw();
    timer = setTimeout(tick, speed());
  }

  function draw() {
    ctx.fillStyle = "#1d4a2e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#215234";
    for (let y = 0; y < N; y++) for (let x = (y % 2); x < N; x += 2) ctx.fillRect(x * C, y * C, C, C);
    // berry
    ctx.fillStyle = "#ff4f7b";
    ctx.beginPath(); ctx.arc(food.x * C + C / 2, food.y * C + C / 2 + 1, C * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9ef01a"; ctx.fillRect(food.x * C + C / 2 - 1, food.y * C + 3, 3, 5);
    // snake
    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? "#c6ff5e" : i % 2 ? "#9ef01a" : "#8ad916";
      const pad = i === 0 ? 1 : 2;
      ctx.beginPath();
      ctx.roundRect(s.x * C + pad, s.y * C + pad, C - pad * 2, C - pad * 2, 5);
      ctx.fill();
    });
    // eyes
    const h = snake[0];
    ctx.fillStyle = "#12321f";
    const ex = dir[1] !== 0 ? [0.3, 0.7] : [0.5 + dir[0] * 0.2, 0.5 + dir[0] * 0.2];
    const ey = dir[0] !== 0 ? [0.3, 0.7] : [0.5 + dir[1] * 0.2, 0.5 + dir[1] * 0.2];
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(h.x * C + ex[k] * C, h.y * C + ey[k] * C, 2.2, 0, Math.PI * 2); ctx.fill(); }
  }

  function start() {
    reset();
    draw();
    overlay.hidden = true;
    running = true;
    clearTimeout(timer);
    timer = setTimeout(tick, speed());
  }

  async function gameOver() {
    running = false;
    const isBest = await Arcade.submitScore(eaten);
    ovTitle.textContent = isBest && eaten > 0 ? "New best!" : "Ouch!";
    ovText.textContent = `You ate ${eaten} berr${eaten === 1 ? "y" : "ies"}.`;
    ovBtn.textContent = "Play again";
    overlay.hidden = false;
    ovBtn.focus();
  }

  let paused = false;
  ovBtn.addEventListener("click", () => {
    if (paused) {
      paused = false;
      overlay.hidden = true;
      running = true;
      timer = setTimeout(tick, speed());
    } else {
      start();
    }
  });

  const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
  document.addEventListener("keydown", (e) => {
    const name = KEYS[e.key] || KEYS[e.key.toLowerCase?.()];
    if (!name) return;
    e.preventDefault();
    if (running) turn(name);
  });

  document.querySelectorAll(".pad button").forEach((b) =>
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (running) turn(b.dataset.dir); })
  );

  // swipe on the board
  let touch = null;
  canvas.addEventListener("pointerdown", (e) => { touch = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointerup", (e) => {
    if (!touch || !running) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    touch = null;
  });

  Arcade.onPause(() => {
    if (!running) return;
    running = false;
    paused = true;
    clearTimeout(timer);
    ovTitle.textContent = "Paused";
    ovText.textContent = `Length ${eaten}. Ready when you are.`;
    ovBtn.textContent = "Keep going";
    overlay.hidden = false;
  });

  reset();
  draw();
})();
