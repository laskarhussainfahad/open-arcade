/*
 * Open Arcade SDK
 * ----------------
 * Include it in your game with:
 *   <script src="../../sdk/arcade.js"></script>
 *
 * Then, whenever a round ends, call:
 *   Arcade.submitScore(42);
 *
 * That's it. The arcade saves the player's best score (on their device only)
 * and shows it above your game. Whether higher or lower is better comes from
 * "score.better" in your game.json ("higher" by default, "lower" for times).
 *
 * Other helpers:
 *   Arcade.getBest()       -> the best score so far, or null
 *   Arcade.onPause(fn)     -> called when the player leaves your game's tab
 *   Arcade.slug            -> your game's folder name
 */
(function () {
  "use strict";

  // games/<slug>/index.html -> <slug>
  const parts = location.pathname.split("/").filter(Boolean);
  const gi = parts.lastIndexOf("games");
  const slug = gi >= 0 && parts[gi + 1] ? parts[gi + 1] : "unknown";
  const key = "open-arcade:best:" + slug;

  let better = "higher";
  const ready = fetch("game.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((m) => { if (m.score && m.score.better === "lower") better = "lower"; })
    .catch(() => {});

  const store = {
    get() {
      try { const v = localStorage.getItem(key); return v === null ? null : Number(v); } catch { return null; }
    },
    set(v) {
      try { localStorage.setItem(key, String(v)); } catch { /* private mode: just don't save */ }
    },
  };

  const tell = (type, data) => {
    if (window.parent !== window) window.parent.postMessage({ source: "open-arcade", slug, type, ...data }, location.origin);
  };

  const pauseHandlers = [];
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseHandlers.forEach((fn) => fn());
  });

  window.Arcade = {
    slug,

    /** Report the score of a finished round. Returns true if it's a new best. */
    async submitScore(score) {
      if (typeof score !== "number" || !Number.isFinite(score)) {
        console.warn("[Open Arcade] submitScore needs a number, got", score);
        return false;
      }
      await ready;
      const best = store.get();
      const isBest = best === null || (better === "lower" ? score < best : score > best);
      if (isBest) store.set(score);
      tell("score", { score, best: isBest ? score : best, isBest });
      return isBest;
    },

    getBest() {
      return store.get();
    },

    onPause(fn) {
      if (typeof fn === "function") pauseHandlers.push(fn);
    },
  };

  tell("ready", {});
})();
