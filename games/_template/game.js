// Example game: click as fast as you can for 5 seconds.
// Replace all of this with your own game. The only arcade-specific line is
// Arcade.submitScore(...) when a round ends.
(function () {
  "use strict";
  const btn = document.getElementById("btn");
  const msg = document.getElementById("msg");
  let clicks = 0;
  let playing = false;

  btn.addEventListener("click", async () => {
    if (!playing) {
      playing = true;
      clicks = 0;
      btn.textContent = "Click!";
      msg.textContent = "Go go go!";
      setTimeout(async () => {
        playing = false;
        btn.textContent = "Play again";
        const isBest = await Arcade.submitScore(clicks); // <- tell the arcade the score
        msg.textContent = `${clicks} clicks. ${isBest ? "New best!" : `Best: ${Arcade.getBest()}`}`;
      }, 5000);
      return;
    }
    clicks++;
    btn.textContent = String(clicks);
  });
})();
