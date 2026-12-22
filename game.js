import * as THREE from "three";

const canvas = document.getElementById("raceCanvas");
const distanceEl = document.getElementById("distance");
const bestEl = document.getElementById("best");
const speedEl = document.getElementById("speed");
const overlay = document.getElementById("gameOverlay");
const titleEl = document.getElementById("overlayTitle");
const textEl = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

const connectionStatus = document.createElement("div");
connectionStatus.textContent = "Offline — local racing remains available";
connectionStatus.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:20;padding:8px 13px;border-radius:20px;background:#7a2630;color:white;font:700 12px system-ui;display:none;pointer-events:none";
document.body.append(connectionStatus);
function updateConnection() { connectionStatus.style.display = navigator.onLine ? "none" : "block"; }
addEventListener("online", updateConnection);
addEventListener("offline", updateConnection);
updateConnection();

let mode = "car";
let bestKey = "zunivo-street-sprint-best";
let best = Number(localStorage.getItem(bestKey) || 0);
let distance = 0, speed = 0, running = false, paused = false;
let steer = 0, lastTime = 0, spawnClock = 0;
bestEl.textContent = best + " m";

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b7d2);
scene.fog = new THREE.Fog(0x91b7d2, 48, 155);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 240);
camera.position.set(0, 7.2, 13);
camera.lookAt(0, 0.2, -12);

scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x536047, 2.1));
const sun = new THREE.DirectionalLight(0xfff0d5, 2.3);
sun.position.set(-12, 22, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const mat = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const roadMat = mat(0x343d4b), lineMat = mat(0xe8e8df), grassMat = mat(0x477b50);
const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 220), roadMat);
road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -75); road.receiveShadow = true; scene.add(road);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), grassMat);
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.08, -80); ground.receiveShadow = true; scene.add(ground);

const laneMarkers = [];
for (let lane = -1; lane <= 1; lane += 2) {
  for (let i = 0; i < 16; i++) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 4.2), lineMat);
    marker.position.set(lane * 2.16, 0.025, -i * 10 - 4);
    scene.add(marker); laneMarkers.push(marker);
  }
}
for (const x of [-6.45, 6.45]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 220), mat(0xd8c99a));
  edge.position.set(x, 0.04, -75); scene.add(edge);
}
const scenery = [];
function makeTree(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, 1.5, 7), mat(0x73513b));
  trunk.position.y = .75; trunk.castShadow = true; group.add(trunk);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.4, 8), mat(0x286044));
  crown.position.y = 2.45; crown.castShadow = true; group.add(crown);
  group.position.set(x, 0, z); group.scale.setScalar(scale); scene.add(group); scenery.push(group);
}
for ((let i = 0; i < 24; i++)) {
  makeTree(-9 - Math.random() * 4, -i * 9 - 10, .75 + Math.random() * .6);
  makeTree(9 + Math.random() * 4, -i * 9 - 14, .75 + Math.random() * .6);
}

function buildVehicle(kind, color, isPlayer = false) {
  const group = new THREE.Group();
  const bodyMat = mat(color, .35, .18), glassMat = mat(0x9bc5d9, .22, .12), tireMat = mat(0x10151c);
  const addBox = (w, h, d, y, material, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(0, y, z); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  if (kind === "bike") {
    const wheelGeo = new THREE.TorusGeometry(.34, .12, 8, 16);
    for (const z of [-.85, .85]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.rotation.y = Math.PI / 2; wheel.position.set(0, .4, z); wheel.castShadow = true; group.add(wheel);
    }
    addBox(.35, .42, 1.15, .92, bodyMat);
    addBox(.48, .16, .55, 1.17, glassMat, -.1);
    const rider = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 10), mat(0x202a3b));
    rider.position.set(0, 1.55, .05); rider.castShadow = true; group.add(rider);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), mat(0xf4c95d));
    helmet.position.set(0, 1.92, -.02); group.add(helmet);
  } else {
    const width = kind === "truck" ? 2.05 : 1.55;
    const length = kind === "truck" ? 4.5 : 3.15;
    addBox(width, .65, length, .72, bodyMat);
    addBox(width * .78, .62, length * .36, 1.28, glassMat, -.38);
    if (kind === "truck") addBox(width * .9, 1.05, length * .42, 1.52, mat(0xc5cbd2), 1.25);
    for (const x of [-width * .53, width * .53]) {
      for (const z of [-length * .34, length * .34]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .22, 12), tireMat);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(x, .38, z); wheel.castShadow = true; group.add(wheel);
      }
    }
    const lampMat = mat(0xfff1bd, .25);
    for (const x of [-width * .32, width * .32]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.25, .16, .08), lampMat);
      lamp.position.set(x, .62, -length / 2 - .04); group.add(lamp);
    }
  }
  group.userData.hitWidth = kind === "truck" ? 1.25 : kind === "bike" ? .65 : .95;
  group.userData.hitLength = kind === "truck" ? 2.25 : kind === "bike" ? .85 : 1.55;
  return group;
}

let player = buildVehicle("car", 0x8e68f5, true);
player.position.set(0, 0, 3); scene.add(player);
const traffic = [];
const trafficColors = [0xe65d52, 0x4ba9d2, 0xe8bd56, 0xe5e8ef, 0x3caa83];
function spawnTraffic() {
  const lane = [-4.25, 0, 4.25][Math.floor(Math.random() * 3)];
  const kind = Math.random() < .15 ? "truck" : "car";
  const vehicle = buildVehicle(kind, trafficColors[Math.floor(Math.random() * trafficColors.length)]);
  vehicle.position.set(lane, 0, -95);
  scene.add(vehicle); traffic.push(vehicle);
}
function clearTraffic() { for (const v of traffic) scene.remove(v); traffic.length = 0; }

function resize() {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function reset() {
  distance = 0; speed = 0; spawnClock = 0; steer = 0;
  player.position.x = 0; player.rotation.z = 0;
  clearTraffic();
  distanceEl.textContent = "0 m"; speedEl.textContent = "0 km/h";
}
function begin() {
  reset(); running = true; paused = false;
  overlay.classList.add("hidden"); pauseBtn.disabled = false; pauseBtn.textContent = "Pause";
  lastTime = performance.now();
}
function endRace() {
  running = false; paused = false;
  best = Math.max(best, Math.floor(distance));
  localStorage.setItem(bestKey, String(best)); bestEl.textContent = best + " m";
  pauseBtn.disabled = true; titleEl.textContent = "Race complete";
  textEl.textContent = "You travelled " + Math.floor(distance) + " metres. Try again and beat your record.";
  startBtn.textContent = "Race again"; overlay.classList.remove("hidden");
}
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - (lastTime || now)) / 1000, .04);
  if (running && !paused) {
    lastTime = now;
    speed = mode === "truck" ? 92 : mode === "bike" ? 148 : 128;
    distance += speed * dt / 3.6;
    const worldSpeed = speed * .19;
    laneMarkers.forEach(m => { m.position.z += worldSpeed * dt; if (m.position.z > 12) m.position.z -= 160; });
    scenery.forEach(t => { t.position.z += worldSpeed * dt; if (t.position.z > 18) t.position.z -= 230; });
    player.position.x = THREE.MathUtils.clamp(player.position.x + steer * dt * 8.5, -4.3, 4.3);
    player.rotation.z = THREE.MathUtils.damp(player.rotation.z, -steer * .13, 7, dt);
    spawnClock -= dt;
    if (spawnClock <= 0) { spawnTraffic(); spawnClock = .95 + Math.random() * .45; }
    for (let i = traffic.length - 1; i >= 0; i--) {
      const v = traffic[i]; v.position.z += worldSpeed * dt;
      const hit = Math.abs(v.position.x - player.position.x) < (v.userData.hitWidth + player.userData.hitWidth) * .62 &&
        Math.abs(v.position.z - player.position.z) < (v.userData.hitLength + player.userData.hitLength) * .42;
      if (hit) { endRace(); break; }
      if (v.position.z > 18) { scene.remove(v); traffic.splice(i, 1); }
    }
    distanceEl.textContent = Math.floor(distance) + " m";
    speedEl.textContent = speed + " km/h";
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

function setMode(next) {
  if (running) return;
  mode = next;
  bestKey = mode === "truck" ? "zunivo-truck-rally-best" : mode === "bike" ? "zunivo-bike-rush-best" : "zunivo-street-sprint-best";
  best = Number(localStorage.getItem(bestKey) || 0); bestEl.textContent = best + " m";
  scene.remove(player);
  player = buildVehicle(mode, mode === "truck" ? 0xe3a34e : mode === "bike" ? 0xe44f62 : 0x8e68f5, true);
  player.position.set(0, 0, 3); scene.add(player);
  document.getElementById("raceName").textContent = mode === "truck" ? "Truck Rally 3D" : mode === "bike" ? "Bike Rush 3D" : "Street Sprint 3D";
  document.getElementById("raceDescription").textContent = mode === "truck" ? "Heavy vehicle • 3D highway run" : mode === "bike" ? "Motorcycle • 3D road run" : "Sports car • 3D highway run";
  titleEl.textContent = mode === "truck" ? "Ready for Truck Rally?" : mode === "bike" ? "Ready for Bike Rush?" : "Ready to race?";
  textEl.textContent = "Steer around traffic and keep your vehicle on the road.";
  startBtn.textContent = "Start race"; reset();
}
startBtn.addEventListener("click", () => { if (paused) { paused = false; overlay.classList.add("hidden"); pauseBtn.textContent = "Pause"; lastTime = performance.now(); } else begin(); });
pauseBtn.addEventListener("click", () => {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? "Resume" : "Pause";
  titleEl.textContent = paused ? "Race paused" : "Ready?";
  textEl.textContent = paused ? "Your race is paused." : "Continue your race.";
  startBtn.textContent = "Resume race"; overlay.classList.toggle("hidden", !paused);
  if (!paused) lastTime = performance.now();
});
function bind(button, direction) {
  button.addEventListener("pointerdown", e => { e.preventDefault(); steer = direction; });
  ["pointerup", "pointercancel", "pointerleave"].forEach(type => button.addEventListener(type, e => { e.preventDefault(); if (steer === direction) steer = 0; }));
}
bind(document.getElementById("leftBtn"), -1);
bind(document.getElementById("rightBtn"), 1);
addEventListener("keydown", e => { if (["ArrowLeft", "a", "A"].includes(e.key)) steer = -1; if (["ArrowRight", "d", "D"].includes(e.key)) steer = 1; });
addEventListener("keyup", e => { if (["ArrowLeft", "a", "A", "ArrowRight", "d", "D"].includes(e.key)) steer = 0; });
document.querySelectorAll(".mode-btn").forEach(btn => btn.addEventListener("click", () => {
  if (running) return;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("selected", b === btn));
  setMode(btn.dataset.mode);
}));
document.addEventListener("visibilitychange", () => { if (document.hidden && running && !paused) pauseBtn.click(); });
addEventListener("resize", resize);
resize();
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
