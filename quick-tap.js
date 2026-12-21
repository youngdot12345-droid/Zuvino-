const zone = document.getElementById("tap-zone");
const message = document.getElementById("message");
const roundLabel = document.getElementById("round");
const lastLabel = document.getElementById("last");
const bestLabel = document.getElementById("best");
const restart = document.getElementById("restart");
const TOTAL_ROUNDS = 5;
let round = 0;
let startedAt = 0;
let timer = null;
let state = "idle";
let results = [];
let best = Number(localStorage.getItem("zunivo-quicktap-best") || 0);

function showBest() { bestLabel.textContent = best ? best + " ms" : "—"; }
function reset() {
  clearTimeout(timer);
  round = 0;
  results = [];
  state = "idle";
  roundLabel.textContent = "0/5";
  lastLabel.textContent = "—";
  zone.className = "";
  zone.disabled = false;
  zone.textContent = "Tap to start";
  message.textContent = "Five rounds. Try to get the lowest average time.";
}
function beginRound() {
  state = "waiting";
  zone.className = "waiting";
  zone.textContent = "Wait for green…";
  message.textContent = "Keep your finger ready, but don't tap yet.";
  const delay = 1400 + Math.random() * 2600;
  timer = setTimeout(() => {
    state = "ready";
    startedAt = performance.now();
    zone.className = "ready";
    zone.textContent = "TAP NOW!";
    message.textContent = "Go!";
  }, delay);
}
function finishRound(ms) {
  results.push(ms);
  roundLabel.textContent = round + "/" + TOTAL_ROUNDS;
  lastLabel.textContent = ms + " ms";
  if (round < TOTAL_ROUNDS) {
    state = "between";
    zone.className = "";
    zone.textContent = "Next round";
    message.textContent = "Reaction: " + ms + " ms. Ready for the next one?";
  } else {
    state = "done";
    const average = Math.round(results.reduce((a,b) => a+b, 0) / results.length);
    if (!best || average < best) {
      best = average;
      localStorage.setItem("zunivo-quicktap-best", String(best));
      showBest();
    }
    zone.className = "";
    zone.textContent = "Play again";
    message.textContent = "Finished! Average: " + average + " ms. Your best average: " + best + " ms.";
  }
}
zone.addEventListener("click", () => {
  if (state === "idle") { round = 1; roundLabel.textContent = "1/" + TOTAL_ROUNDS; beginRound(); return; }
  if (state === "waiting") {
    clearTimeout(timer);
    state = "false";
    zone.className = "";
    zone.textContent = "Start again";
    message.textContent = "Too soon! Wait for green next time.";
    return;
  }
  if (state === "false") { reset(); return; }
  if (state === "ready") { finishRound(Math.round(performance.now() - startedAt)); return; }
  if (state === "between") { round++; beginRound(); roundLabel.textContent = round + "/" + TOTAL_ROUNDS; return; }
  if (state === "done") { reset(); return; }
});
restart.addEventListener("click", reset);
showBest();
