/*
 * Hoops: a 45-second basketball shooter.
 * Drag back from the ball (like a slingshot) and let go to shoot.
 *
 * The court is drawn in a fixed 800x500 "world" and scaled to fit the screen,
 * so all the numbers below are in world units.
 */
(function () {
  "use strict";

  // ---------- tuning ----------
  const GRAVITY = 1500;
  const BALL_R = 16;
  const MAX_PULL = 200;       // how far you can drag (world units)
  const POWER = 7.2;          // launch speed per unit of drag
  const ROUND_SECONDS = 45;

  // The court is a "world" that gets scaled to fit the screen. Wide screens get
  // an 800x500 court; phones held upright get a taller 480x760 one.
  let W, H, FLOOR, RIM_Y, RIM_FRONT, RIM_BACK, BOARD, SPAWN_MIN, SPAWN_MAX, THREE_POINT_X;
  function setWorld(portrait) {
    W = portrait ? 480 : 800;
    H = portrait ? 760 : 500;
    FLOOR = H - 40;
    RIM_Y = FLOOR - (portrait ? 290 : 245);
    BOARD = { x: W - 88, top: RIM_Y - 105, bottom: RIM_Y + 17 };
    RIM_FRONT = { x: BOARD.x - 80, y: RIM_Y, r: 4 };
    RIM_BACK = { x: BOARD.x - 16, y: RIM_Y, r: 4 };
    SPAWN_MIN = portrait ? 40 : 90;
    SPAWN_MAX = BOARD.x - (portrait ? 190 : 222);
    THREE_POINT_X = SPAWN_MIN + (SPAWN_MAX - SPAWN_MIN) * 0.6; // shots from left of this line are worth 3
  }

  setWorld(false);

  // ---------- elements ----------
  const canvas = document.getElementById("court");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const timeEl = document.getElementById("time");
  const overlay = document.getElementById("overlay");
  const ovTitle = document.getElementById("ov-title");
  const ovText = document.getElementById("ov-text");
  const ovBtn = document.getElementById("ov-btn");
  const sr = document.getElementById("sr");

  // ---------- state ----------
  let state = "ready"; // ready | playing | paused | over
  let score = 0;
  let timeLeft = ROUND_SECONDS;
  let ball;
  let drag = null;           // { x, y } current pointer while aiming
  let popups = [];           // floating "+2" texts
  let netSwing = 0;
  let streak = 0;

  // world <-> screen
  let scale = 1, offX = 0, offY = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const portrait = w / h < 0.9;
    if (portrait !== (W === 480)) {
      setWorld(portrait);
      if (ball && !ball.flying) newBall();
    }
    scale = Math.min(w / W, h / H);
    offX = (w - W * scale) / 2;
    offY = (h - H * scale) / 2;
  }
  window.addEventListener("resize", resize);

  function toWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left - offX) / scale, y: (e.clientY - rect.top - offY) / scale };
  }

  // ---------- ball ----------

  function newBall() {
    const x = SPAWN_MIN + Math.random() * (SPAWN_MAX - SPAWN_MIN);
    ball = {
      x, y: FLOOR - BALL_R, vx: 0, vy: 0, spin: 0,
      startX: x,
      flying: false, scored: false, touched: false, dead: false,
      flightTime: 0, scoredAt: 0,
    };
  }

  function launchVelocity() {
    let dx = ball.x - drag.x, dy = ball.y - drag.y;
    const len = Math.hypot(dx, dy);
    if (len > MAX_PULL) { dx *= MAX_PULL / len; dy *= MAX_PULL / len; }
    return { vx: dx * POWER, vy: dy * POWER, pull: Math.min(len, MAX_PULL) };
  }

  // ---------- input ----------

  canvas.addEventListener("pointerdown", (e) => {
    if (state !== "playing" || ball.flying) return;
    const p = toWorld(e);
    // Grab anywhere near the ball (generous on touch screens).
    if (Math.hypot(p.x - ball.x, p.y - ball.y) > 110) return;
    drag = p;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  });

  canvas.addEventListener("pointermove", (e) => {
    if (drag) drag = toWorld(e);
  });

  function release() {
    if (!drag) return;
    const v = launchVelocity();
    if (v.pull > 12) {
      ball.vx = v.vx;
      ball.vy = v.vy;
      ball.flying = true;
    }
    drag = null;
    canvas.classList.remove("dragging");
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", () => { drag = null; canvas.classList.remove("dragging"); });

  // ---------- physics ----------

  function bounceOffPoint(p) {
    const dx = ball.x - p.x, dy = ball.y - p.y;
    const dist = Math.hypot(dx, dy);
    const min = BALL_R + p.r;
    if (dist >= min || dist === 0) return;
    const nx = dx / dist, ny = dy / dist;
    ball.x = p.x + nx * min;
    ball.y = p.y + ny * min;
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= 1.55 * vn * nx;
      ball.vy -= 1.55 * vn * ny;
      ball.touched = true;
    }
  }

  function step(dt) {
    const prevY = ball.y;
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.spin += (ball.vx * dt) / BALL_R;

    bounceOffPoint(RIM_FRONT);
    bounceOffPoint(RIM_BACK);

    // backboard (front face)
    if (ball.x + BALL_R > BOARD.x && ball.x < BOARD.x + 10 && ball.y > BOARD.top && ball.y < BOARD.bottom && ball.vx > 0) {
      ball.x = BOARD.x - BALL_R;
      ball.vx *= -0.6;
      ball.touched = true;
    }

    // over or behind the backboard: that shot can't count any more
    if (ball.x - BALL_R > BOARD.x + 10) ball.dead = true;

    // floor and walls
    if (ball.y + BALL_R > FLOOR) {
      ball.y = FLOOR - BALL_R;
      ball.vy *= -0.55;
      ball.vx *= 0.85;
      if (Math.abs(ball.vy) < 60) ball.vy = 0;
    }
    if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx) * 0.6; }
    if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.6; }

    // basket: the ball's centre passes down through the rim, between the two rim points
    if (!ball.scored && !ball.dead && ball.vy > 0 && prevY < RIM_Y && ball.y >= RIM_Y && ball.x > RIM_FRONT.x + 2 && ball.x < RIM_BACK.x - 2) {
      scoreBasket();
    }
  }

  function scoreBasket() {
    ball.scored = true;
    ball.scoredAt = ball.flightTime;
    netSwing = 1;
    let pts = ball.startX < THREE_POINT_X ? 3 : 2;
    let label = `+${pts}`;
    if (!ball.touched) { pts += 1; label = `Swish! +${pts}`; }
    streak += 1;
    if (streak >= 3) label += ` ×${streak}`;
    score += pts;
    scoreEl.textContent = score;
    popups.push({ text: label, x: (RIM_FRONT.x + RIM_BACK.x) / 2, y: RIM_Y - 40, life: 1 });
    sr.textContent = `Scored ${pts}. Total ${score}.`;
  }

  // ---------- loop ----------

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;

    if (state === "playing") {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; endRound(); }
      timeEl.textContent = Math.ceil(timeLeft);
      timeEl.classList.toggle("low", timeLeft <= 10);

      if (ball.flying) {
        ball.flightTime += dt;
        const SUB = 6;
        for (let i = 0; i < SUB; i++) step(dt / SUB);
        const resting = ball.y >= FLOOR - BALL_R - 0.5 && Math.abs(ball.vy) < 1 && Math.abs(ball.vx) < 40;
        const done = (ball.scored && ball.flightTime - ball.scoredAt > 0.9) || resting || ball.flightTime > 4 || (ball.dead && ball.y > FLOOR - BALL_R - 2);
        if (done) {
          if (!ball.scored) streak = 0;
          newBall();
        }
      }
    }

    popups.forEach((p) => { p.life -= dt * 0.9; p.y -= dt * 40; });
    popups = popups.filter((p) => p.life > 0);
    netSwing = Math.max(0, netSwing - dt * 2.2);

    draw(now / 1000);
    requestAnimationFrame(frame);
  }

  // ---------- drawing ----------

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // background fills the whole canvas, court is letterboxed inside it
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height / dpr);
    bg.addColorStop(0, "#1b2350");
    bg.addColorStop(1, "#101632");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);

    // crowd lights
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < Math.ceil(W / 90); i++) {
      ctx.beginPath();
      ctx.arc(60 + i * 90, 60, 26 + 4 * Math.sin(t * 1.4 + i), 0, Math.PI * 2);
      ctx.fill();
    }

    // wooden floor
    ctx.fillStyle = "#c9803f";
    ctx.fillRect(-400, FLOOR, W + 800, 200);
    ctx.fillStyle = "#b8722f";
    for (let x = -400; x < W + 400; x += 70) ctx.fillRect(x, FLOOR, 3, 200);
    ctx.fillStyle = "#e2a466";
    ctx.fillRect(-400, FLOOR, W + 800, 4);

    // three-point line and label
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(THREE_POINT_X - 2, FLOOR, 4, 40);
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("3 PT", THREE_POINT_X - 32, FLOOR + 26);
    ctx.fillText("2 PT", THREE_POINT_X + 34, FLOOR + 26);

    // pole and backboard
    ctx.fillStyle = "#59607f";
    ctx.fillRect(BOARD.x + 26, BOARD.top + 40, 10, FLOOR - BOARD.top - 40);
    ctx.fillRect(BOARD.x + 6, BOARD.top + 50, 30, 8);
    ctx.fillStyle = "#f4f6fb";
    ctx.fillRect(BOARD.x, BOARD.top, 10, BOARD.bottom - BOARD.top);
    ctx.fillStyle = "#e8483f";
    ctx.fillRect(BOARD.x, RIM_Y - 46, 10, 40);

    // net (behind the ball's front half, drawn before ball)
    drawNet();

    // aim guide
    if (drag && !ball.flying) drawAim();

    // ball
    drawBall();

    // rim front edge drawn over the ball so it looks like it goes "in"
    ctx.strokeStyle = "#ff6a1a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(RIM_FRONT.x, RIM_Y);
    ctx.lineTo(BOARD.x, RIM_Y);
    ctx.stroke();

    // popups
    ctx.textAlign = "center";
    popups.forEach((p) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.font = "900 30px system-ui, sans-serif";
      ctx.fillStyle = "#ffc233";
      ctx.strokeStyle = "#101632";
      ctx.lineWidth = 6;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;
  }

  function drawNet() {
    const sway = Math.sin(performance.now() / 60) * 6 * netSwing;
    const top = RIM_Y + 3, bottom = RIM_Y + 52;
    const l = RIM_FRONT.x, r = RIM_BACK.x + 6;
    const bl = l + 12 + sway, br = r - 12 + sway;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const tx = l + ((r - l) * i) / 5;
      const bx = bl + ((br - bl) * i) / 5;
      ctx.moveTo(tx, top);
      ctx.lineTo(bx, bottom);
    }
    for (let j = 1; j <= 3; j++) {
      const f = j / 3.2;
      ctx.moveTo(l + (bl - l) * f, top + (bottom - top) * f);
      ctx.lineTo(r + (br - r) * f, top + (bottom - top) * f);
    }
    ctx.stroke();
  }

  function drawAim() {
    const v = launchVelocity();
    // pull band
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(ball.x - v.vx / POWER, ball.y - v.vy / POWER);
    ctx.stroke();
    ctx.setLineDash([]);

    // short preview of the arc (only the start, so it's still a skill shot)
    ctx.fillStyle = "#ffffff";
    for (let i = 1; i <= 9; i++) {
      const tt = i * 0.045;
      const x = ball.x + v.vx * tt;
      const y = ball.y + v.vy * tt + 0.5 * GRAVITY * tt * tt;
      ctx.globalAlpha = 1 - i / 10;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBall() {
    // shadow
    const h = FLOOR - ball.y;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.3 - h / 1200)})`;
    ctx.beginPath();
    ctx.ellipse(ball.x, FLOOR + 3, BALL_R * (1 - Math.min(h, 300) / 600), 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.spin);
    ctx.fillStyle = "#f07b26";
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5a2a0a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-BALL_R, 0); ctx.lineTo(BALL_R, 0);
    ctx.moveTo(0, -BALL_R); ctx.lineTo(0, BALL_R);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-BALL_R * 1.15, 0, BALL_R * 0.8, -0.9, 0.9);
    ctx.arc(BALL_R * 1.15, 0, BALL_R * 0.8, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // a gentle pulse tells new players which thing to drag
    if (state === "playing" && !ball.flying && !drag && score === 0) {
      const p = (Math.sin(performance.now() / 250) + 1) / 2;
      ctx.strokeStyle = `rgba(255,194,51,${0.3 + p * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R + 8 + p * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // ---------- rounds ----------

  function startRound() {
    score = 0;
    streak = 0;
    timeLeft = ROUND_SECONDS;
    scoreEl.textContent = "0";
    popups = [];
    newBall();
    state = "playing";
    overlay.hidden = true;
    last = performance.now();
  }

  async function endRound() {
    state = "over";
    drag = null;
    const isBest = await Arcade.submitScore(score);
    ovTitle.textContent = isBest && score > 0 ? "New best!" : "Time's up";
    ovText.textContent = `You scored ${score} point${score === 1 ? "" : "s"}.` + (!isBest && Arcade.getBest() !== null ? ` Your best is ${Arcade.getBest()}.` : "");
    ovBtn.textContent = "Play again";
    overlay.hidden = false;
    ovBtn.focus();
  }

  ovBtn.addEventListener("click", () => {
    if (state === "paused") {
      state = "playing";
      overlay.hidden = true;
      last = performance.now();
    } else {
      startRound();
    }
  });

  Arcade.onPause(() => {
    if (state !== "playing") return;
    state = "paused";
    drag = null;
    ovTitle.textContent = "Paused";
    ovText.textContent = `${Math.ceil(timeLeft)} seconds left, ${score} points so far.`;
    ovBtn.textContent = "Keep playing";
    overlay.hidden = false;
  });

  resize();
  newBall();
  requestAnimationFrame(frame);
})();
