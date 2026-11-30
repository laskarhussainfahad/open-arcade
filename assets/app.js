/*
 * Open Arcade hub
 * Reads games/games.json (a list of folder names), loads each game's game.json,
 * and shows them on the shelf. Clicking a game opens it in a frame at #/play/<slug>.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const shelfView = $("shelf-view");
  const playView = $("play-view");
  const shelf = $("shelf");
  const statusEl = $("status");
  const search = $("search");
  const tagsEl = $("tags");
  const frame = $("frame");

  const BEST_KEY = (slug) => "open-arcade:best:" + slug;
  let games = [];
  let activeTag = "All";

  // ---------- loading ----------

  async function loadGames() {
    const slugs = await fetch("games/games.json").then((r) => r.json());
    const loaded = await Promise.all(
      slugs.map((slug) =>
        fetch(`games/${slug}/game.json`)
          .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
          .then((m) => ({ slug, ...m }))
          .catch(() => {
            console.warn(`[Open Arcade] Skipped "${slug}": games/${slug}/game.json is missing or invalid.`);
            return null;
          })
      )
    );
    return loaded.filter(Boolean);
  }

  // ---------- helpers ----------

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function getBest(slug) {
    try {
      const v = localStorage.getItem(BEST_KEY(slug));
      return v === null ? null : Number(v);
    } catch {
      return null;
    }
  }

  function formatScore(game, value) {
    if (value === null || value === undefined) return "";
    const label = game.score?.label || "points";
    return `${value.toLocaleString("en-IN")} ${label}`;
  }

  // Pick black or white text for a label colour.
  function inkFor(hex) {
    const n = parseInt(String(hex || "#888").replace("#", ""), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#141a3d" : "#ffffff";
  }

  // ---------- shelf ----------

  function renderTags() {
    const all = ["All", ...new Set(games.flatMap((g) => g.tags || []))];
    tagsEl.innerHTML = all
      .map((t) => `<button type="button" class="tag" aria-pressed="${t === activeTag}">${esc(t)}</button>`)
      .join("");
  }

  function renderShelf() {
    const q = search.value.trim().toLowerCase();
    const list = games.filter((g) => {
      const text = `${g.title} ${g.description} ${(g.tags || []).join(" ")} ${g.author?.name || ""}`.toLowerCase();
      return (activeTag === "All" || (g.tags || []).includes(activeTag)) && (!q || text.includes(q));
    });

    const cards = list.map((g) => {
      const best = getBest(g.slug);
      const color = g.color || "#5B6CFF";
      return `
        <li>
          <a class="cart" href="#/play/${encodeURIComponent(g.slug)}" style="--label:${esc(color)};--label-ink:${inkFor(color)}">
            <span class="cart-art"><img src="games/${esc(g.slug)}/thumb.svg" alt="" loading="lazy" width="320" height="200"></span>
            <span class="cart-label">
              <span class="cart-title">${esc(g.title)}</span>
              <span class="cart-desc">${esc(g.description)}</span>
              <span class="cart-meta">
                <span>by ${esc(g.author?.name || "Anonymous")}</span>
                ${best !== null ? `<span class="cart-best">Best ${esc(formatScore(g, best))}</span>` : ""}
              </span>
            </span>
          </a>
        </li>`;
    });

    // The empty slot at the end invites people to contribute.
    if (!q && activeTag === "All") {
      cards.push(`
        <li>
          <a class="cart cart-slot" href="https://github.com/laskarhussainfahad/open-arcade/blob/main/CONTRIBUTING.md" rel="noopener">
            <span class="slot-plus" aria-hidden="true">+</span>
            <span class="cart-title">Your game here</span>
            <span class="cart-desc">Copy the template folder, make something small and fun, open a pull request.</span>
          </a>
        </li>`);
    }

    shelf.innerHTML = cards.join("");
    statusEl.textContent = list.length === 0 ? `No games match "${search.value.trim()}". Try another word, or add that game yourself.` : "";
  }

  tagsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".tag");
    if (!btn) return;
    activeTag = btn.textContent;
    renderTags();
    renderShelf();
  });
  search.addEventListener("input", renderShelf);

  // ---------- play view ----------

  let current = null;

  function showBest(game) {
    const best = getBest(game.slug);
    $("play-best").textContent = best === null ? "" : `Best: ${formatScore(game, best)}`;
  }

  function openGame(slug) {
    const game = games.find((g) => g.slug === slug);
    if (!game) {
      location.hash = "#/";
      return;
    }
    current = game;
    document.title = `${game.title} · Open Arcade`;
    $("play-name").textContent = game.title;
    $("play-author").innerHTML = game.author?.github
      ? `by <a href="https://github.com/${esc(game.author.github)}" rel="noopener">${esc(game.author.name)}</a>`
      : `by ${esc(game.author?.name || "Anonymous")}`;
    $("play-controls").textContent = game.controls ? `How to play: ${game.controls}` : "";
    playView.style.setProperty("--label", game.color || "#5B6CFF");
    showBest(game);
    frame.title = game.title;
    frame.src = `games/${slug}/index.html`;
    shelfView.hidden = true;
    playView.hidden = false;
    window.scrollTo(0, 0);
    frame.addEventListener("load", () => frame.focus(), { once: true });
  }

  function closeGame() {
    current = null;
    frame.src = "about:blank";
    playView.hidden = true;
    shelfView.hidden = false;
    document.title = "Open Arcade: small games anyone can play, and anyone can add";
    renderShelf(); // best scores may have changed
  }

  $("restart").addEventListener("click", () => {
    if (!current) return;
    frame.src = `games/${current.slug}/index.html`;
  });

  let toastTimer;
  function toast(text) {
    const el = $("toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  // Messages from the SDK inside the game frame.
  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.source !== "open-arcade" || !current) return;
    if (e.data.slug !== current.slug) return;
    if (e.data.type === "score") {
      showBest(current);
      if (e.data.isBest) toast(`New best: ${formatScore(current, e.data.score)}`);
    }
  });

  // ---------- routing ----------

  function route() {
    const m = location.hash.match(/^#\/play\/([\w-]+)/);
    if (m) openGame(decodeURIComponent(m[1]));
    else if (current || !playView.hidden) closeGame();
  }

  window.addEventListener("hashchange", route);

  loadGames()
    .then((list) => {
      games = list;
      renderTags();
      renderShelf();
      route();
    })
    .catch(() => {
      statusEl.textContent = "Couldn't load the games list. Refresh the page to try again.";
    });
})();
