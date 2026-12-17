"use strict";

const $ = id => document.getElementById(id);
const drivers = [
  {name:"タートル坊や", paint:"#f04b37", speed:188, acceleration:157, grip:1.07},
  {name:"うさぎさん", paint:"#de64a1", speed:181, acceleration:215, grip:1.16},
  {name:"くまさん", paint:"#da8e31", speed:200, acceleration:113, grip:.94},
  {name:"フクロウ", paint:"#399dc6", speed:184, acceleration:169, grip:1.30},
  {name:"カラス大王", paint:"#8155ae", speed:211, acceleration:132, grip:.82}
];
const kartSprites = makeKartSprites(drivers);
const courses = [
  {name:"こもれびの森", sky:"#82cfe5", ground:"#559952", alternate:"#4e914d", road:"#d7b281", edge:"#275637", detail:"#245e3d", light:"#93c35d", width:68,
    points:[[321,345],[175,353],[89,295],[92,155],[161,92],[276,108],[390,90],[542,119],[557,245],[505,329]]},
  {name:"きのみ川のほとり", sky:"#9ed8db", ground:"#4f9f9b", alternate:"#499692", road:"#e7c38d", edge:"#235c66", detail:"#307875", light:"#89cbc0", width:64,
    points:[[316,354],[173,350],[84,270],[105,123],[212,87],[273,167],[366,184],[434,92],[544,128],[555,264],[470,345]]},
  {name:"カラス大王の山", sky:"#c5a5c9", ground:"#826786", alternate:"#785f7d", road:"#d1afaa", edge:"#46364f", detail:"#543c60", light:"#af91a4", width:60,
    points:[[326,359],[186,354],[83,300],[91,181],[166,93],[289,91],[334,150],[280,219],[379,258],[484,231],[478,132],[551,91],[567,279],[489,346]]},
  {name:"Tフラッグ・サーキット", difficulty:"超難関", sky:"#8dbdeb", ground:"#477b50", alternate:"#3e7149",
    road:"#62646f", roadShade:"#575963", edge:"#26394a", detail:"#254c41", light:"#a4c46d", width:46,
    cornerPenalty:108, bridge:[19,22], underpass:[8,10],
    points:[[168,350],[94,340],[58,281],[77,211],[122,174],[171,192],[206,163],[249,166],[266,211],
      [316,221],[361,263],[430,332],[522,349],[575,299],[575,234],[522,211],[486,236],[451,206],
      [496,110],[388,111],[316,184],[262,267],[227,327]]}
];

const wrap = (n, total) => ((n % total) + total) % total;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const W = 640, H = 440, LAPS = 3;
const track = $("track");
const ctx = track.getContext("2d");
ctx.imageSmoothingEnabled = false;
const map = document.createElement("canvas");
map.width = W;
map.height = H;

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
courses.forEach(course => {
  course.path = makePath(course.points);
  if (course.bridge) {
    const atPoint = index => course.path.nodes[index*18];
    course.path.bridge = course.bridge.map(atPoint);
    course.path.underpass = course.underpass.map(atPoint);
  }
});

function roadHeight(path, distance) {
  if (!path.bridge) return 0;
  const [start,end] = path.bridge;
  const progress = (wrap(distance,path.length)-start.distance)/(end.distance-start.distance);
  return 34*Math.sin(Math.PI*clamp(progress,0,1))**2;
}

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
  return {height:roadHeight(path,d), x:a.x + (b.x-a.x)*t - Math.sin(angle)*lane,
    y:a.y + (b.y-a.y)*t + Math.cos(angle)*lane, angle};
}

function bendAt(path, distance) {
  const a = position(path,distance-20);
  const b = position(path,distance+8);
  const c = position(path,distance+36);
  const first = Math.atan2(b.y-a.y,b.x-a.x);
  const second = Math.atan2(c.y-b.y,c.x-b.x);
  return clamp(wrap(second-first+Math.PI,2*Math.PI)-Math.PI,-1,1);
}

function paintCourse(g, course, preview = false) {
  const canvas = g.canvas;
  g.save();
  if (preview) {
    g.fillStyle = course.ground;
    g.fillRect(0,0,canvas.width,canvas.height);
    const scale = Math.min(canvas.width/W,canvas.height/H);
    g.translate((canvas.width-W*scale)/2,(canvas.height-H*scale)/2);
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
  function paintRoad(segment, closed) {
    g.beginPath();
    segment.forEach(({x,y}, i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    if (closed) g.closePath();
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
  }
  paintRoad(nodes,true);
  if (course.path.bridge) {
    const [start,end] = course.path.bridge;
    paintRoad(nodes.filter(node => node.distance >= start.distance && node.distance <= end.distance),false);
  }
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
    art.width = preview ? 182 : 84;
    art.height = preview ? 70 : 80;
    art.setAttribute("aria-hidden","true");
    const g = art.getContext("2d");
    if (preview) paintCourse(g,item,true);
    else {
      g.imageSmoothingEnabled = false;
      g.drawImage(kartSprites[index].front,0,0,art.width,art.height);
    }
    button.append(art,item.name);
    if (item.difficulty) {
      const difficulty = document.createElement("span");
      difficulty.className = "course-difficulty";
      difficulty.textContent = item.difficulty;
      button.append(difficulty);
    }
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
  const driver = drivers[driverIndex];
  $("driver-stats").textContent = `${driver.name}　加速 ${Math.round(driver.acceleration/215*100)} / 最高速 ${Math.round(driver.speed/211*100)} / 旋回 ${Math.round(driver.grip/1.30*100)}`;
}
buildChoices(drivers,$("drivers"),driverButtons,index => select(0,index),false);
buildChoices(courses,$("courses"),courseButtons,index => select(1,index),true);
select(0,0);

let sound = false, audio;
const melody = [
  72,76,79,76,74,77,81,77, 76,79,84,79,81,79,77,null,
  69,72,76,72,71,74,77,74, 72,76,79,81,79,76,74,null,
  77,81,84,81,79,84,88,84, 81,84,89,88,86,84,81,null,
  76,79,84,79,77,81,86,81, 79,77,74,71,72,76,72,null
];
const bassRoots = [48,53,48,55,45,55,48,55,53,48,53,55,48,53,55,48];
const beatStep = 60/150/2;
let musicGain, nextMusicStep;

function playTone(frequency, duration, type, volume, when, output) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.001,when);
  gain.gain.linearRampToValueAtTime(volume,when+.006);
  gain.gain.exponentialRampToValueAtTime(.001,when+duration);
  oscillator.connect(gain).connect(output);
  oscillator.start(when);
  oscillator.stop(when+duration);
}
function beep(frequency, duration = .13) {
  if (!sound || !audio || audio.state !== "running") return;
  playTone(frequency,duration,"square",.04,audio.currentTime,audio.destination);
}
function updateMusic() {
  if (!sound || audio?.state !== "running" || state !== "race" || race.count > 0 || document.hidden) {
    if (musicGain) {
      musicGain.disconnect();
      musicGain = undefined;
    }
    return;
  }
  if (!musicGain) {
    musicGain = audio.createGain();
    musicGain.connect(audio.destination);
    nextMusicStep = Math.ceil(race.elapsed/beatStep);
  }
  // Skip missed notes if the browser stalls. Schedule slightly ahead for steady timing.
  nextMusicStep = Math.max(nextMusicStep,Math.ceil((race.elapsed-.035)/beatStep));
  const offset = nextMusicStep*beatStep-race.elapsed;
  if (offset > .09) return;
  const step = nextMusicStep++ % melody.length;
  const when = audio.currentTime+Math.max(0,offset);
  const note = melody[step];
  const frequency = midi => 440*2**((midi-69)/12);
  if (note !== null) playTone(frequency(note),.15,"square",.016,when,musicGain);
  if (step%2 === 0) {
    const bass = bassRoots[Math.floor(step/4)] + (step%4 === 2 ? 7 : 0);
    playTone(frequency(bass),.18,"triangle",.045,when,musicGain);
  }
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
  updateMusic();
});

const keys = new Set(), pointers = new Map();
const bindings = {ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",
  ArrowUp:"gas",KeyW:"gas",ArrowDown:"brake",KeyS:"brake"};
let state = "menu", race, lastFrame = performance.now();
const controlButtons = [...document.querySelectorAll("[data-drive]")];
document.addEventListener("gesturestart",event => {
  if (state !== "menu") event.preventDefault();
},{passive:false});

function clearInputs() {
  keys.clear();
  pointers.clear();
  controlButtons.forEach(button => button.classList.remove("active"));
}
controlButtons.forEach(button => {
  // Driving uses pointer events. Suppress Safari's follow-up tap gesture.
  button.addEventListener("touchend",event => event.preventDefault(),{passive:false});
  button.addEventListener("pointerdown",event => {
    if (event.button !== 0 || state !== "race") return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,button.dataset.drive);
  });
  const dpad = button.closest(".dpad");
  if (dpad) {
    button.addEventListener("pointermove",event => {
      if (state !== "race" || !button.hasPointerCapture(event.pointerId)) return;
      const direction = document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-drive]");
      if (direction && dpad.contains(direction)) pointers.set(event.pointerId,direction.dataset.drive);
      else pointers.delete(event.pointerId);
    });
  }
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
    distance:course.path.length*fraction, lane:[-1,1,0,-1,1][i]*Math.min(15,course.width/3), ready:0
  }));
  race = {course,racers,player:racers[0],stars,count:3,elapsed:0,signal:3};
  paintCourse(map.getContext("2d"),course);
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
  const bend = bendAt(course.path,player.distance);
  const cornerSpeed = driver.speed - Math.abs(bend)*(course.cornerPenalty ?? 80)/driver.grip;
  const skid = Math.max(0,player.speed-cornerSpeed);
  const turn = Number(Boolean(input.right)) - Number(Boolean(input.left));
  // Positive lane is to the right of the kart along the course.
  const half = course.width / 2;
  const steering = turn*100*driver.grip*Math.min(1,player.speed/50);
  const outward = bend*skid*1.9/driver.grip;
  const edgeRecovery = turn ? 0 : Math.sign(player.lane)*Math.max(0,Math.abs(player.lane)-half+12)*1.15;
  player.lane = clamp(player.lane+(steering-outward-edgeRecovery)*dt,-half-9,half+9);
  player.boost = Math.max(0,player.boost-dt);
  const offroad = Math.abs(player.lane) > half-6;
  const targetSpeed = input.brake ? 28 : input.gas ? (offroad ? 78 : driver.speed+(player.boost ? 68 : 0)) : 0;
  const deceleration = input.brake ? 415 : offroad ? 245 : 105;
  player.speed += clamp(targetSpeed-player.speed,-deceleration*dt,driver.acceleration*dt);
  race.cornerLabel = offroad ? "コース外" : Math.abs(bend) > .42
    ? (bend > 0 ? "右カーブ" : "左カーブ") : "";
  for (const other of racers.slice(1)) {
    if (other.distance >= length*LAPS) continue;
    const rival = drivers[other.id];
    const rivalBend = bendAt(course.path,other.distance);
    const pace = rival.speed*.96 - Math.abs(rivalBend)*32/rival.grip;
    other.speed += clamp(pace-other.speed,-230*dt,rival.acceleration*.88*dt);
    const line = rivalBend*14 + Math.sin(other.distance/123+other.id*2)*8;
    other.lane += (line-other.lane)*dt*3.6;
    other.distance += other.speed*dt*(1+clamp(rivalBend*other.lane/65,-.26,.26));
    const gap = other.distance-player.distance;
    if (gap > 0 && gap < 17 && Math.abs(other.lane-player.lane) < 12 && player.speed > other.speed) {
      player.speed -= 80*dt;
    }
  }
  const previous = player.distance;
  const lineFactor = 1+clamp(bend*player.lane/65,-.26,.26);
  player.distance = Math.min(length*LAPS,player.distance+player.speed*dt*lineFactor);
  for (const star of stars) {
    const distance = wrap(star.distance-previous,length);
    if (race.elapsed >= star.ready && distance <= player.distance-previous+7 &&
        Math.abs(star.lane-player.lane) < 13) {
      player.boost = .95;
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
const HORIZON = 130;
const FOCAL_LENGTH = 285;
const CAMERA_HEIGHT = 34;
const NEAR = 12;

function drawLandscape(course, angle) {
  ctx.fillStyle = course.sky;
  ctx.fillRect(0,0,W,HORIZON);
  // Repeat the skyline so its movement wraps as the camera turns.
  const shift = wrap(angle * 82,160);
  for (let x=-160-shift; x<W; x+=160) {
    ctx.fillStyle = course.light;
    ctx.fillRect(x,HORIZON-22,160,22);
    ctx.fillRect(x+19,HORIZON-37,62,15);
    ctx.fillRect(x+35,HORIZON-49,30,12);
    ctx.fillStyle = course.detail;
    ctx.fillRect(x+83,HORIZON-14,70,14);
    ctx.fillRect(x+99,HORIZON-29,40,15);
  }
  ctx.fillStyle = course.ground;
  ctx.fillRect(0,HORIZON,W,H-HORIZON);
  for (let distance=16; distance<280; distance+=18) {
    const phase = wrap(race.player.distance,18);
    const y1 = HORIZON + FOCAL_LENGTH * CAMERA_HEIGHT / (distance+phase);
    const y2 = HORIZON + FOCAL_LENGTH * CAMERA_HEIGHT / (distance+phase+8);
    ctx.fillStyle = course.alternate;
    ctx.fillRect(0,y2,W,y1-y2);
  }
}

function drawRearKart(index, boosting) {
  ctx.drawImage(kartSprites[index].rear,-21,-37);
  if (boosting) {
    const flame = Math.floor(race.elapsed*42)%3;
    ctx.fillStyle = "#f78233";
    ctx.fillRect(-8,-2,4,4+flame);
    ctx.fillRect(4,-2,4,6-flame);
    ctx.fillStyle = "#fff080";
    ctx.fillRect(-7,-2,2,3);
    ctx.fillRect(5,-2,2,3);
  }
}

function drawDrivingView() {
  const {course,player,racers,stars,elapsed} = race;
  const path = course.path;
  const ahead = position(path,player.distance+13);
  const behind = position(path,player.distance-13);
  const angle = Math.atan2(ahead.y-behind.y,ahead.x-behind.x);
  const forwardX = Math.cos(angle), forwardY = Math.sin(angle);
  const kart = position(path,player.distance,player.lane);
  const cameraX = kart.x - forwardX*44, cameraY = kart.y - forwardY*44;
  const cameraPoint = ({x,y,height}) => {
    const dx = x-cameraX, dy = y-cameraY;
    return {side:dy*forwardX-dx*forwardY, depth:dx*forwardX+dy*forwardY, height};
  };
  const project = ({side,depth,height}) => {
    const scale = FOCAL_LENGTH/depth;
    return {x:W/2+side*scale,y:HORIZON+(CAMERA_HEIGHT+kart.height-height)*scale,scale};
  };
  function polygon(points,color) {
    const clipped = [];
    points.forEach((point,i) => {
      const previous = points[(i+points.length-1)%points.length];
      if ((point.depth >= NEAR) !== (previous.depth >= NEAR)) {
        const t = (NEAR-previous.depth)/(point.depth-previous.depth);
        clipped.push({side:previous.side+(point.side-previous.side)*t,depth:NEAR,
          height:previous.height+(point.height-previous.height)*t});
      }
      if (point.depth >= NEAR) clipped.push(point);
    });
    if (clipped.length < 3) return;
    ctx.beginPath();
    clipped.map(project).forEach(({x,y},i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  const half = course.width/2;
  const first = Math.floor((player.distance-95)/8)*8;
  const last = first+440;
  function strip(start,end,left,right,color) {
    polygon([[start,left],[end,left],[end,right],[start,right]].map(
      ([distance,lane]) => cameraPoint(position(path,distance,lane))),color);
  }
  drawLandscape(course,angle);
  const sections = [];
  function addSection(start) {
    const depth = cameraPoint(position(path,start+4)).depth;
    sections.push({start,depth});
  }
  for (let start=first; start<last; start+=8) addSection(start);
  if (path.bridge) {
    for (const [entry,exit] of [path.bridge,path.underpass]) {
      const midpoint = position(path,(entry.distance+exit.distance)/2);
      if (Math.hypot(midpoint.x-kart.x,midpoint.y-kart.y) > 170) continue;
      const lap = Math.round((player.distance-(entry.distance+exit.distance)/2)/path.length);
      const entryDistance = entry.distance+lap*path.length;
      const exitDistance = exit.distance+lap*path.length;
      for (let start=Math.floor(entryDistance/8)*8; start<exitDistance; start+=8) {
        if (start < first || start >= last) addSection(start);
      }
    }
  }
  sections.sort((a,b) => b.depth-a.depth);
  for (const {start} of sections) {
    const alternate = wrap(start,16) === 0;
    // Slight overlap keeps subpixel seams from showing through the road.
    const end = start+8.1;
    strip(start,end,-half-4,half+4,alternate ? "#fbf0d5" : "#ad483d");
    strip(start,end,-half,half,alternate ? course.road : (course.roadShade ?? "#ccb08d"));
    if (alternate) strip(start,start+4,-.8,.8,"#fff0bb");
    if (roadHeight(path,start+4) > 12) {
      strip(start,end,-half-4,-half-1,course.edge);
      strip(start,end,half+1,half+4,course.edge);
    }
  }
  // Draw the start line once per visible lap.
  const line = Math.ceil(first/path.length)*path.length;
  if (line < last) {
    for (let row=-half; row<half-.1; row+=course.width/8) {
      const odd = Math.round((row+half)/(course.width/8))%2;
      strip(line-3,line,row,row+course.width/8,odd ? "#fff7de" : "#31382b");
      strip(line,line+3,row,row+course.width/8,odd ? "#31382b" : "#fff7de");
    }
  }

  const objects = [];
  const add = (type,point,data) => {
    const view = cameraPoint(point);
    if (view.depth >= NEAR && view.depth < 330) objects.push({type,...view,data});
  };
  for (const racer of racers) {
    if (racer === player || Math.abs(racer.distance-player.distance) < last-first ||
        wrap(racer.distance-player.distance,path.length) < last-first) {
      add("kart",position(path,racer.distance,racer.lane),racer);
    }
  }
  for (const star of stars) {
    if (elapsed >= star.ready && wrap(star.distance-player.distance+30,path.length)<last-first) {
      add("star",position(path,star.distance,star.lane),star);
    }
  }
  for (let distance=Math.ceil(first/23)*23; distance<last; distance+=23) {
    const side = wrap(Math.round(distance/23),2) ? 1 : -1;
    add("marker",position(path,distance,side*(half+9)),null);
  }
  objects.sort((a,b) => b.depth-a.depth);
  for (const object of objects) {
    const {x,y,scale} = project(object);
    if (x < -100 || x > W+100 || y > H+80) continue;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    const spriteScale = Math.min(4,scale*.39);
    ctx.scale(spriteScale,spriteScale);
    if (object.type === "kart") {
      drawRearKart(object.data.id,object.data.boost>0);
    } else if (object.type === "star") {
      ctx.fillStyle = "#715426";
      ctx.fillRect(-7,-15,14,9);
      ctx.fillRect(-4,-18,8,15);
      ctx.fillStyle = "#ffdf4b";
      ctx.fillRect(-6,-13,12,5);
      ctx.fillRect(-2,-17,4,13);
      ctx.fillStyle = "#fff8c9";
      ctx.fillRect(-1,-14,2,3);
    } else {
      ctx.fillStyle = course.edge;
      ctx.fillRect(-3,-16,6,16);
      ctx.fillStyle = course.light;
      ctx.fillRect(-2,-15,4,6);
    }
    ctx.restore();
  }
}

function renderRace() {
  const {course,racers,player,elapsed,count} = race;
  drawDrivingView();
  const mapX = W-115, mapY = 62, mapWidth = 106, mapHeight = 73;
  ctx.fillStyle = "#173d2b";
  ctx.fillRect(mapX-2,mapY-2,mapWidth+4,mapHeight+4);
  ctx.drawImage(map,mapX,mapY,mapWidth,mapHeight);
  for (const racer of [...racers.slice(1),player]) {
    const {x,y} = position(course.path,racer.distance,racer.lane);
    const size = racer === player ? 4 : 3;
    ctx.fillStyle = racer === player ? "#fff5b3" : "#302c31";
    ctx.fillRect(mapX+x/W*mapWidth-size/2,mapY+y/H*mapHeight-size/2,size,size);
  }
  $("rank").textContent = `${raceRank()} / 5`;
  $("lap").textContent = `${clamp(1+Math.floor(player.distance/course.path.length),1,LAPS)} / ${LAPS}`;
  $("time").textContent = formatTime(elapsed);
  const corner = race.cornerLabel || "";
  if ($("corner").textContent !== corner) $("corner").textContent = corner;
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
  updateMusic();
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange",updateMusic);
requestAnimationFrame(frame);
