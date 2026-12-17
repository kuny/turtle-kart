"use strict";

const $ = id => document.getElementById(id);
const drivers = [
  {name:"タートル坊や", paint:"#f04b37", face:"#ffdc45", speed:187, grip:1.05},
  {name:"うさぎさん", paint:"#de64a1", face:"#fff4df", speed:192, grip:1.18},
  {name:"くまさん", paint:"#da8e31", face:"#b97339", speed:196, grip:.87},
  {name:"フクロウ", paint:"#399dc6", face:"#ca8c51", speed:189, grip:1.12},
  {name:"カラス大王", paint:"#8155ae", face:"#4c4967", speed:199, grip:.94}
];
const courses = [
  {name:"こもれびの森", ground:"#559952", alternate:"#4e914d", road:"#d7b281", edge:"#275637", detail:"#245e3d", light:"#93c35d", width:68,
    points:[[321,345],[175,353],[89,295],[92,155],[161,92],[276,108],[390,90],[542,119],[557,245],[505,329]]},
  {name:"きのみ川のほとり", ground:"#4f9f9b", alternate:"#499692", road:"#e7c38d", edge:"#235c66", detail:"#307875", light:"#89cbc0", width:64,
    points:[[316,354],[173,350],[84,270],[105,123],[212,87],[273,167],[366,184],[434,92],[544,128],[555,264],[470,345]]},
  {name:"カラス大王の山", ground:"#826786", alternate:"#785f7d", road:"#d1afaa", edge:"#46364f", detail:"#543c60", light:"#af91a4", width:60,
    points:[[326,359],[186,354],[83,300],[91,181],[166,93],[289,91],[334,150],[280,219],[379,258],[484,231],[478,132],[551,91],[567,279],[489,346]]}
];

const wrap = (n, total) => ((n % total) + total) % total;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const W = 640, H = 440, LAPS = 3;
const track = $("track");
const ctx = track.getContext("2d");
const background = document.createElement("canvas");
background.width = W;
background.height = H;

function makePath(points) {
  const nodes = [];
  const coordinate = (a,b,c,d,t) =>
    .5 * (2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t*t*t);
  points.forEach((_, i) => {
    const [a,b,c,d] = [-1,0,1,2].map(offset => points[wrap(i + offset, points.length)]);
    for (let step = 0; step < 18; step++) {
      const t = step / 18;
      nodes.push({x:coordinate(a[0],b[0],c[0],d[0],t), y:coordinate(a[1],b[1],c[1],d[1],t)});
    }
  });
  nodes.push({...nodes[0]});
  let length = 0;
  nodes.forEach((node, i) => {
    if (i) length += Math.hypot(node.x - nodes[i-1].x, node.y - nodes[i-1].y);
    node.distance = length;
  });
  return {nodes, length};
}
courses.forEach(course => { course.path = makePath(course.points); });

function position(path, distance, lane = 0) {
  const {nodes, length} = path;
  const d = wrap(distance, length);
  let low = 0, high = nodes.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (nodes[mid].distance <= d) low = mid;
    else high = mid;
  }
  const a = nodes[low], b = nodes[high];
  const t = (d - a.distance) / (b.distance - a.distance);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  return {x:a.x + (b.x-a.x)*t - Math.sin(angle)*lane,
    y:a.y + (b.y-a.y)*t + Math.cos(angle)*lane, angle};
}

function pixelKart(g, index) {
  const driver = drivers[index];
  const box = (x,y,w,h,color) => { g.fillStyle = color; g.fillRect(x,y,w,h); };
  box(-13,3,26,11,"#192b25");
  box(-10,0,20,13,driver.paint);
  box(-7,10,14,4,"#252d29");
  box(-8,7,16,2,"#fff0bf");
  box(-11,5,4,3,"#fff6c7");
  box(7,5,4,3,"#fff6c7");
  if (index === 1) {
    box(-8,-16,5,11,"#362d31"); box(3,-16,5,11,"#362d31");
    box(-7,-15,3,9,"#ff8db9"); box(4,-15,3,9,"#ff8db9");
  } else if (index === 2 || index === 3) {
    box(-8,-11,5,6,"#442e26"); box(3,-11,5,6,"#442e26");
    box(-7,-10,3,4,driver.face); box(4,-10,3,4,driver.face);
  } else if (index === 4) {
    box(-6,-13,12,5,"#eab63c"); box(-5,-15,2,3,"#ffda61");
    box(3,-15,2,3,"#ffda61");
  } else {
    box(-10,-3,7,8,"#2f8650");
    box(-9,-2,3,4,"#91bf58");
  }
  box(-8,-8,16,11,"#292720");
  box(-6,-7,12,9,driver.face);
  if (index === 0) {
    box(-6,-10,11,4,"#fff9e1"); box(-1,-10,3,2,"#e74536");
    box(-7,-7,15,2,"#ed3a2d");
  }
  if (index === 3 || index === 4) {
    box(-5,-5,4,5,"#fff0d2"); box(1,-5,4,5,"#fff0d2");
    box(-1,0,3,2,"#ffd24f");
  } else {
    box(-5,-1,2,1,"#f78e86"); box(3,-1,2,1,"#f78e86");
  }
  box(-4,-5,1,3,"#262522"); box(3,-5,1,3,"#262522");
}

function paintCourse(g, course, preview = false) {
  const canvas = g.canvas;
  g.save();
  if (preview) {
    g.fillStyle = course.ground;
    g.fillRect(0,0,canvas.width,canvas.height);
    const scale = canvas.height / 360;
    g.translate((canvas.width - W*scale)/2, -42*scale);
    g.scale(scale,scale);
  }
  g.fillStyle = course.ground;
  g.fillRect(0,0,W,H);
  g.fillStyle = course.alternate;
  for (let y=0; y<H; y+=20) {
    for (let x=(y%40)/2; x<W; x+=20) g.fillRect(x,y,10,10);
  }
  for (let i=0; i<170; i++) {
    const x = (i*103 + i*i*13)%W, y = (i*139 + i*i*7)%H;
    g.fillStyle = course.detail;
    g.fillRect(x-3,y,9,5);
    g.fillRect(x,y-4,4,10);
    g.fillStyle = course.light;
    g.fillRect(x-1,y-2,4,4);
  }
  const {nodes} = course.path;
  g.beginPath();
  nodes.forEach(({x,y}, i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
  g.closePath();
  g.lineJoin = "round";
  g.lineWidth = course.width + 13;
  g.strokeStyle = course.edge;
  g.stroke();
  g.lineWidth = course.width + 7;
  g.strokeStyle = "#fff0cb";
  g.stroke();
  g.setLineDash([12,12]);
  g.strokeStyle = "#b34e43";
  g.stroke();
  g.setLineDash([]);
  g.lineWidth = course.width;
  g.strokeStyle = course.road;
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = "#fff0cb88";
  g.setLineDash([5,16]);
  g.stroke();
  g.setLineDash([]);
  const start = position(course.path,0);
  g.translate(start.x,start.y);
  g.rotate(start.angle);
  for (let row=0; row<8; row++) {
    const size = course.width / 8;
    for (let col=0; col<2; col++) {
      g.fillStyle = (row+col)%2 ? "#fff7de" : "#31382b";
      g.fillRect(col*size-size,row*size-course.width/2,size+.3,size+.3);
    }
  }
  g.restore();
}

let driverIndex = 0, courseIndex = 0, menuRow = 0;
const driverButtons = [], courseButtons = [];
function buildChoices(items, parent, buttons, choose, preview) {
  items.forEach((item, index) => {
    const button = document.createElement("button");
    button.className = "choice";
    const art = document.createElement("canvas");
    art.width = preview ? 182 : 68;
    art.height = preview ? 52 : 44;
    art.setAttribute("aria-hidden","true");
    const g = art.getContext("2d");
    if (preview) paintCourse(g,item,true);
    else {
      g.translate(34,22);
      g.scale(1.37,1.37);
      pixelKart(g,index);
    }
    button.append(art,item.name);
    button.addEventListener("click", () => choose(index));
    parent.append(button);
    buttons.push(button);
  });
}
function select(row, index) {
  menuRow = row;
  if (row === 0) driverIndex = index;
  if (row === 1) courseIndex = index;
  driverButtons.forEach((button,i) => button.setAttribute("aria-pressed",i === driverIndex));
  courseButtons.forEach((button,i) => button.setAttribute("aria-pressed",i === courseIndex));
}
buildChoices(drivers,$("drivers"),driverButtons,index => select(0,index),false);
buildChoices(courses,$("courses"),courseButtons,index => select(1,index),true);
select(0,0);

let sound = false, audio;
function beep(frequency, duration = .13) {
  if (!sound || !audio || audio.state !== "running") return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.04,audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime+duration);
}
$("sound").addEventListener("click", () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  sound = !sound;
  $("sound").textContent = `サウンド ${sound ? "ON" : "OFF"}`;
  $("sound").setAttribute("aria-pressed",sound);
  if (sound) {
    audio ||= new Audio();
    audio.resume().then(() => beep(560)).catch(() => {});
  }
});

const keys = new Set(), pointers = new Map();
const bindings = {ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",
  ArrowUp:"gas",KeyW:"gas",ArrowDown:"brake",KeyS:"brake"};
let state = "menu", race, lastFrame = performance.now();
const controlButtons = [...document.querySelectorAll("[data-drive]")];
function clearInputs() {
  keys.clear();
  pointers.clear();
  controlButtons.forEach(button => button.classList.remove("active"));
}
controlButtons.forEach(button => {
  button.addEventListener("pointerdown",event => {
    if (event.button !== 0 || state !== "race") return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,button.dataset.drive);
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(type => {
    button.addEventListener(type,event => pointers.delete(event.pointerId));
  });
  button.addEventListener("contextmenu",event => event.preventDefault());
});

function startRace() {
  clearInputs();
  const course = courses[courseIndex];
  const order = [driverIndex,...drivers.keys()].filter((id,i) => i === 0 || id !== driverIndex);
  const racers = order.map((id,i) => ({
    id, distance:-24 - Math.floor(i/2)*26, lane:i%2 ? 14 : -14, speed:0, boost:0
  }));
  const stars = [0.13,0.32,0.52,0.72,0.9].map((fraction,i) => ({
    distance:course.path.length*fraction, lane:[-15,15,0,-15,15][i], ready:0
  }));
  race = {course,racers,player:racers[0],stars,count:3,elapsed:0,signal:3};
  paintCourse(background.getContext("2d"),course);
  $("menu").hidden = true;
  $("race").hidden = false;
  $("overlay").hidden = true;
  $("race-course").textContent = course.name;
  state = "race";
  beep(435);
  renderRace();
  $("pause").focus({preventScroll:true});
  window.scrollTo(0,0);
}

function returnMenu() {
  clearInputs();
  state = "menu";
  $("race").hidden = true;
  $("menu").hidden = false;
  $("start").focus();
}
function showOverlay(title, detail, action) {
  $("dialog-title").textContent = title;
  $("dialog-text").textContent = detail;
  $("again").textContent = action;
  $("overlay").hidden = false;
  $("again").focus();
}
function pauseRace() {
  if (state !== "race") return;
  clearInputs();
  state = "pause";
  showOverlay("一時停止","準備ができたらレースにもどろう。","レースにもどる");
}
function resumeRace() {
  state = "race";
  $("overlay").hidden = true;
  $("pause").focus({preventScroll:true});
}
$("start").addEventListener("click",startRace);
$("pause").addEventListener("click",pauseRace);
$("again").addEventListener("click",() => state === "pause" ? resumeRace() : startRace());
$("back").addEventListener("click",returnMenu);
window.addEventListener("blur",() => { clearInputs(); pauseRace(); });
document.addEventListener("visibilitychange",() => {
  if (document.hidden) { clearInputs(); pauseRace(); }
});

function moveMenu(dx,dy) {
  select(clamp(menuRow+dy,0,2),menuRow+dy === 0 || (!dy && menuRow === 0)
    ? wrap(driverIndex+dx,drivers.length) : wrap(courseIndex+dx,courses.length));
  [driverButtons[driverIndex],courseButtons[courseIndex],$("start")][menuRow].focus();
}
document.addEventListener("keydown",event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const {code} = event;
  if (state === "menu" && code.startsWith("Arrow")) {
    event.preventDefault();
    moveMenu(Number(code === "ArrowRight")-Number(code === "ArrowLeft"),
      Number(code === "ArrowDown")-Number(code === "ArrowUp"));
  } else if (code === "Escape" && !event.repeat) {
    if (state === "race") pauseRace();
    else if (state === "pause") resumeRace();
    else if (state === "finish") returnMenu();
  } else if (state === "race" && bindings[code]) {
    event.preventDefault();
    keys.add(code);
  } else if ((state === "pause" || state === "finish") && code === "Tab") {
    event.preventDefault();
    (document.activeElement === $("again") ? $("back") : $("again")).focus();
  }
});
document.addEventListener("keyup",event => keys.delete(event.code));

let previousPad = {};
function pollPad() {
  const pad = navigator.getGamepads?.().find(candidate => candidate?.connected);
  const pressed = i => !!pad?.buttons[i]?.pressed;
  const axis = i => pad?.axes[i] || 0;
  const input = {left:pressed(14) || axis(0)<-.28, right:pressed(15) || axis(0)>.28,
    up:pressed(12) || axis(1)<-.55, down:pressed(13) || axis(1)>.55,
    a:pressed(0), b:pressed(1), start:pressed(9), gas:pressed(0)||pressed(7),
    brake:pressed(1)||pressed(6)};
  const just = key => input[key] && !previousPad[key];
  if (state === "menu") {
    if (just("left")) moveMenu(-1,0);
    if (just("right")) moveMenu(1,0);
    if (just("up")) moveMenu(0,-1);
    if (just("down")) moveMenu(0,1);
    if (just("start") || (just("a") && menuRow === 2)) startRace();
    else if (just("a")) moveMenu(0,1);
  } else if (state === "race" && just("start")) pauseRace();
  else if (state === "pause") {
    if (just("start") || just("a")) resumeRace();
    else if (just("b")) returnMenu();
  } else if (state === "finish") {
    if (just("a") || just("start")) startRace();
    else if (just("b")) returnMenu();
  }
  previousPad = input;
  return input;
}

function updateRace(dt,pad) {
  if (race.count > 0) {
    race.count = Math.max(0,race.count-dt);
    const signal = Math.ceil(race.count);
    if (signal !== race.signal) beep(signal ? 435 : 750,signal ? .12 : .27);
    race.signal = signal;
    return;
  }
  const {course,player,racers,stars} = race;
  const {length} = course.path;
  race.elapsed += dt;
  const input = {...pad};
  for (const key of keys) input[bindings[key]] = true;
  for (const action of pointers.values()) input[action] = true;
  controlButtons.forEach(button => button.classList.toggle("active",!!input[button.dataset.drive]));
  const driver = drivers[player.id];
  const turn = Number(Boolean(input.right)) - Number(Boolean(input.left));
  // Positive lane is to the right of the kart along the course.
  const half = course.width / 2;
  player.lane = clamp(player.lane+turn*100*driver.grip*dt*Math.min(1,player.speed/50),-half-9,half+9);
  player.boost = Math.max(0,player.boost-dt);
  const offroad = Math.abs(player.lane) > half-6;
  const targetSpeed = input.brake ? 28 : input.gas ? (offroad ? 78 : driver.speed+(player.boost ? 92 : 0)) : 0;
  const acceleration = input.brake ? 415 : input.gas ? 165 : 105;
  player.speed += clamp(targetSpeed-player.speed,-acceleration*dt,acceleration*dt);
  for (const other of racers.slice(1)) {
    if (other.distance >= length*LAPS) continue;
    const pace = [164,146,177,155,169][other.id];
    other.speed = Math.min(pace,other.speed+110*dt);
    other.lane += (Math.sin(other.distance/123+other.id*2)*19-other.lane)*dt*2.4;
    other.distance += other.speed*dt;
    const gap = other.distance-player.distance;
    if (gap > 0 && gap < 17 && Math.abs(other.lane-player.lane) < 12 && player.speed > other.speed) {
      player.speed -= 80*dt;
    }
  }
  const previous = player.distance;
  player.distance = Math.min(length*LAPS,player.distance+player.speed*dt);
  for (const star of stars) {
    const distance = wrap(star.distance-previous,length);
    if (race.elapsed >= star.ready && distance <= player.distance-previous+7 &&
        Math.abs(star.lane-player.lane) < 13) {
      player.boost = 1.35;
      star.ready = race.elapsed+4;
      beep(870);
    }
  }
  if (Math.floor(Math.max(0,player.distance)/length) > Math.floor(Math.max(0,previous)/length)) beep(620);
  if (player.distance >= length*LAPS) {
    state = "finish";
    clearInputs();
    beep(995,.35);
    const rank = raceRank();
    showOverlay(rank === 1 ? "ゆうしょう！" : `${rank}位でゴール！`,
      `${course.name}　${formatTime(race.elapsed)}`,"もういちど走る");
  }
}
function formatTime(time) {
  const ticks = Math.floor(time*100);
  return `${Math.floor(ticks/6000)}:${String(Math.floor(ticks/100)%60).padStart(2,"0")}.${String(ticks%100).padStart(2,"0")}`;
}
function raceRank() {
  return 1+race.racers.filter(racer => racer !== race.player &&
    (racer.distance > race.player.distance || racer.distance >= race.course.path.length*LAPS)).length;
}
function renderRace() {
  const {course,racers,stars,player,elapsed,count} = race;
  ctx.drawImage(background,0,0);
  for (const star of stars) {
    if (elapsed < star.ready) continue;
    const p = position(course.path,star.distance,star.lane);
    ctx.fillStyle = "#735324";
    ctx.fillRect(p.x-7,p.y-4,14,8);
    ctx.fillRect(p.x-4,p.y-7,8,14);
    ctx.fillStyle = "#ffdf4b";
    ctx.fillRect(p.x-6,p.y-2,12,4);
    ctx.fillRect(p.x-2,p.y-6,4,12);
    ctx.fillStyle = "#fff8c9";
    ctx.fillRect(p.x-1,p.y-2,2,3);
  }
  const sprites = racers.map(racer => ({racer,...position(course.path,racer.distance,racer.lane)}));
  sprites.sort((a,b) => a.y-b.y);
  for (const {racer,x,y,angle} of sprites) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(angle+Math.PI/2);
    if (racer.boost > 0) {
      ctx.fillStyle = "#ffe057";
      ctx.fillRect(-7,10,4,8+Math.sin(elapsed*65)*4);
      ctx.fillRect(3,10,4,8+Math.cos(elapsed*65)*4);
    }
    pixelKart(ctx,racer.id);
    ctx.restore();
    if (racer === player) {
      ctx.fillStyle = "#16362a";
      ctx.fillRect(x-7,y-24,14,9);
      ctx.fillStyle = "#fff0a4";
      ctx.fillRect(x-5,y-22,10,3);
      ctx.fillRect(x-2,y-19,4,3);
    }
  }
  $("rank").textContent = `${raceRank()} / 5`;
  $("lap").textContent = `${clamp(1+Math.floor(player.distance/course.path.length),1,LAPS)} / ${LAPS}`;
  $("time").textContent = formatTime(elapsed);
  const label = count > 0 ? String(Math.ceil(count)) : elapsed < .65 ? "GO!" : "";
  if ($("count").textContent !== label) $("count").textContent = label;
}
function frame(now) {
  const dt = clamp((now-lastFrame)/1000,0,.05);
  lastFrame = now;
  const pad = pollPad();
  if (state === "race") {
    updateRace(dt,pad);
    renderRace();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
