/* ============================================================
   Dino Quiz Runner — FULL Combined + New Obstacles
   - 36 mạng; va chạm/sai câu trừ 1 mạng (flash đỏ + i-frame 1.2s)
   - Câu hỏi 12s; ghép INTERNET
   - Tile parallax 6 lớp; bố cục đẹp
   - Thêm 6 chướng ngại vật mới (ground + air)
============================================================ */
const ASSETS = {
  // Player
  player_run1:"assets/RedRun1TRSH.png",
  player_run2:"assets/RedRun2TRSH.png",
  player_jump1:"assets/RedJumpUpTRSH.png",
  player_jump2:"assets/RedJumpDownTRSH.png",
  player_crouch:"assets/RedDash1TRSH.png",
  player:"assets/player.png",

  // Obstacles (ground)
  cactus:"assets/tiktok.png",
  obstacle2:"assets/facebook.png",
  obstacle3:"assets/instagram.png",
  obstacle4:"assets/chatgpt.png",

  // Obstacles (air)
  bird:"assets/no-wifi.png",
  bird2:"assets/bird2.png",
  bird3:"assets/bird3.png",
  air_obstacle:"assets/air_obstacle.png",

  // Tiles
  sky1:"assets/sep1.jpg",
  sky2:"assets/sep4.jpg",
  sky3:"assets/sep3.jpg",
  mountain1:"assets/meme2.png",
  mountain2:"assets/mountain2.png",
  mountain3:"assets/mountain3.png",
  tree_far1:"assets/meme2.png",
  tree_far2:"assets/meme5.png",
  tree_far3:"assets/meme6.png",
  tree_mid1:"assets/meme3.png",
  tree_mid2:"assets/meme4.png",
  tree_mid3:"assets/meme2.png",
  bush1:"assets/meme7.png",
  bush2:"assets/meme8.png",
  bush3:"assets/bush3.png",
  ground_tile:"assets/ground_tile.png",

  // Icon
  heart:"assets/heart.png",

  //Quest
  block: "assets/giftbox.png"
};

const AUDIO = {
  jump:"assets/sfx-jump.mp3",
  correct:"assets/sfx-correct.mp3",
  wrong:"assets/sfx-wrong.mp3",
  hit:"assets/sfx-hit.mp3",
  bgm:"assets/bgm.mp3"
};

const images={}; for(const k in ASSETS){ images[k]=new Image(); images[k].src=ASSETS[k]; }
const sfx={ jump:new Audio(AUDIO.jump), correct:new Audio(AUDIO.correct), wrong:new Audio(AUDIO.wrong), hit:new Audio(AUDIO.hit) };
const bgm=new Audio(AUDIO.bgm); bgm.loop=true;

let muted=false, masterVolume=0.6, bgmEnabled=true;
function playSfx(n){ if(muted) return; const a=sfx[n]?.cloneNode(); if(!a) return; a.volume=masterVolume; a.play().catch(()=>{}); }
function startBgm(){ if(!muted && bgmEnabled){ bgm.volume=masterVolume*0.5; bgm.play().catch(()=>{});} }
function stopBgm(){ bgm.pause(); bgm.currentTime=0; }

/* ======================= GAME STATE ======================= */
const canvas=document.getElementById("game"), ctx=canvas.getContext("2d");

// Ground placement
const GROUND_H = 40;
const GROUND_Y = canvas.height - GROUND_H;
const GRAVITY = 0.35;
const JUMP_VELOCITY = -10;

let player={ x:120, y:GROUND_Y, w:56,h:64,hBase:64,hCrouch:40, crouching:false, vy:0, onGround:true };
let lives=3, damageTimer=0, invincibleUntil=0;

const QUESTIONS = [
  {
    title: "Internet Basics",
    body: "What do we use to access the Internet?",
    choices: ["A computer or phone", "A book", "A pen", "A TV remote"],
    correct: 0
  },
  {
    title: "Social Media",
    body: "Which one is a social media app?",
    choices: ["Instagram", "Calculator", "Paint", "Clock"],
    correct: 0
  },
  {
    title: "Online Actions",
    body: "We use Google to ___ information.",
    choices: ["cook", "search for", "drive", "listen to"],
    correct: 1
  },
  {
    title: "Email",
    body: "Which one is an email service?",
    choices: ["Gmail", "YouTube", "Spotify", "Camera"],
    correct: 0
  },
  {
    title: "Web Safety",
    body: "You should NOT share your ___ online.",
    choices: ["favorite color", "password", "hobbies", "pet name"],
    correct: 1
  },
  {
    title: "Wi-Fi",
    body: "Wi-Fi helps us connect to the Internet ___.",
    choices: ["without wires", "with fire", "with paper", "with food"],
    correct: 0
  },
  {
    title: "Online Study",
    body: "Which app can be used for online learning?",
    choices: ["Zoom", "Maps", "Weather", "Gallery"],
    correct: 0
  },
  {
    title: "Internet Use",
    body: "We watch videos online on ___",
    choices: ["YouTube", "Excel", "Word", "Paint"],
    correct: 0
  }
];

const WORD="INTERNET"; let hintProgress=""; const hintEl=document.getElementById("hint");
let questionPool=shuffle([...QUESTIONS]); let currentQuestion=null; let quizActive=false;
// === GỢI Ý NGẪU NHIÊN (chỉ thêm) ===
// Mảng đánh dấu vị trí đã mở (ban đầu false)
let revealed = new Array(WORD.length).fill(false);

// Lấy ngẫu nhiên 1 vị trí CHƯA mở
function getRandomUnrevealedIndex(){
  const idxs = [];
  for (let i = 0; i < WORD.length; i++){
    if (!revealed[i]) idxs.push(i);
  }
  if (!idxs.length) return -1;
  return idxs[Math.floor(Math.random() * idxs.length)];
}


let obstacles=[], lastSpawnType=null;
let score=0, speed=3.5, frame=0;
let running=false, paused=false, gameOver=false;

let startTime=null, lastQuestionAt=null;
const QUESTION_INTERVAL_MS=12000;
const MIN_OBS_GAP_PX=320, MIN_OBS_GAP_MS=1300; let lastSpawnTimeMs=0;

/* === Spawn sizes for new obstacles (giữ đồng bộ với PNG) === */
const SIZE = {
  cactus:{w:40,h:40}, obstacle2:{w:46,h:34}, obstacle3:{w:56,h:34}, obstacle4:{w:44,h:44},
  bird:{w:48,h:32}, bird2:{w:52,h:28}, bird3:{w:40,h:20}, air_obstacle:{w:48,h:20},
  block:{w:40,h:40}

};

/* ================== TILE PARALLAX CONFIG ================== */
const TILE_CONFIG = [
  { key:"sky",
        keys:["sky1","sky2","sky3"],
        speed:0.04,
        baseY: canvas.height,
        scale: 0.5,
        gap: 0,
        align:"bottom" },
  // Núi + meme nền xa
  { key:"mountains",  keys:["mountain1","mountain2","mountain3"], speed:0.12, baseY:190, scale:0.2, gap:400,  align:"bottom" },
  // Meme xa (đã nhỏ lại)
  { key:"trees_far",  keys:["tree_far1","tree_far2","tree_far3"], speed:0.22, baseY:240, scale:0.2, gap:420,  align:"bottom" },
  // Meme trung (không che player)
  { key:"trees_mid",  keys:["tree_mid1","tree_mid2","tree_mid3"], speed:0.34, baseY:265, scale:0.2, gap:440, align:"bottom" },
  // Bụi gần
  { key:"bushes_near",keys:["bush1","bush2","bush3"],             speed:0.48, baseY:285, scale:0.1,  gap:460, align:"bottom" },
  // Mặt đất
  { key:"ground",     keys:["ground_tile"],                        speed:1.00, baseY:canvas.height, scale:0.9, gap:0, align:"ground" }
];


let TILE_BG=[];
function initTileLayers() { TILE_BG = TILE_CONFIG.map(cfg => ({ ...cfg, tiles: generateTiles(cfg) })); }
function generateTiles(cfg){
  const tiles=[]; let x=0;
  while(x < canvas.width + 240){
    const pick = cfg.keys[Math.floor(Math.random()*cfg.keys.length)];
    const img = images[pick];
    const w0 = (img.naturalWidth && img.naturalWidth > 0)
      ? img.naturalWidth
      : (img.width && img.width > 0 ? img.width : canvas.width);

    const h0 = img.naturalHeight || img.height || 100;
    const w = Math.round(w0 * cfg.scale);
    const h = Math.round(h0 * cfg.scale);
    tiles.push({ imgKey: pick, x, w, h });
      x += w + (cfg.gap || 0);
  }
  return tiles;
}
function drawParallax(){
  for(const layer of TILE_BG){
    for(const tile of layer.tiles){
      const img=images[tile.imgKey];
      let drawY=0;
      if(layer.align==="full"){
        ctx.drawImage(img, tile.x, 0, canvas.width, canvas.height);
      }else{
        if(layer.align==="ground") drawY = canvas.height - tile.h;
        else if(layer.align==="bottom") drawY = layer.baseY - tile.h;
        ctx.drawImage(img, tile.x, drawY, tile.w, tile.h);
      }
      tile.x -= speed * layer.speed;
    }
    while(layer.tiles.length && layer.tiles[0].x + layer.tiles[0].w < -240) layer.tiles.shift();
    while(layer.tiles.length && layer.tiles[layer.tiles.length-1].x < canvas.width + 240){
      const last=layer.tiles[layer.tiles.length-1];
      const pick=layer.keys[Math.floor(Math.random()*layer.keys.length)];
      const img=images[pick];
      const w0=img.naturalWidth||img.width||120;
      const h0=img.naturalHeight||img.height||100;
      const w=Math.round(w0*layer.scale), h=Math.round(h0*layer.scale);
      layer.tiles.push({ imgKey: pick, x:last.x + last.w + (layer.gap||0), w, h });
    }
  }
}

/* ======================= GAME LOOP ======================= */
function loop(){ if(!running||paused) return; update(); draw(); requestAnimationFrame(loop); }

function tooCloseToLastObstacle(){
  let rightmost=-1;
  for(const o of obstacles){ if((o.type==="cactus"||o.type==="bird"||o.type==="obstacle2"||o.type==="obstacle3"||o.type==="obstacle4"||o.type==="bird2"||o.type==="bird3"||o.type==="air_obstacle") && o.x>rightmost) rightmost=o.x; }
  if(rightmost<0) return false;
  return (960 - rightmost) < MIN_OBS_GAP_PX;
}

/* ========================= UPDATE ======================== */
function update(){
  if(gameOver) return;
  frame++; score+=1; speed+=0.0003;

  player.h = player.crouching ? player.hCrouch : player.hBase;
  player.vy += GRAVITY; player.y += player.vy;
  if(player.y>=GROUND_Y){ player.y=GROUND_Y; player.vy=0; player.onGround=true; }

  // spawn schedule
  const wantGround=(frame%130===0);
  const wantAir=(frame%220===0)&&(Math.random()<0.5);
  let spawnChoice=null;
  if(wantGround && wantAir) spawnChoice=(lastSpawnType==='ground')?'air':'ground';
  else if(wantGround) spawnChoice='ground';
  else if(wantAir) spawnChoice='air';

  if(spawnChoice){
    const nowMs=performance.now();
    if((nowMs-lastSpawnTimeMs)>=MIN_OBS_GAP_MS && !tooCloseToLastObstacle()){
      if(spawnChoice==='ground'){
        const groundTypes=["cactus","obstacle2","obstacle3","obstacle4"];
        const gtype=groundTypes[(Math.random()*groundTypes.length)|0];
        const gw=SIZE[gtype].w, gh=SIZE[gtype].h;
        obstacles.push({x:960,y:GROUND_Y-gh,w:gw,h:gh,type:gtype});
        lastSpawnType='ground';
      }else{
        const airTypes=["bird","bird2","bird3","air_obstacle"];
        const atype=airTypes[(Math.random()*airTypes.length)|0];
        const aw=SIZE[atype].w, ah=SIZE[atype].h;
        const flyY=GROUND_Y-(80+Math.random()*80);
        obstacles.push({x:960,y:flyY,w:aw,h:ah,type:atype});
        lastSpawnType='air';
      }
      lastSpawnTimeMs=nowMs;
    }
  }

  // question block every 12s
  const now=performance.now();
  const elapsedFromStart=startTime? now-startTime : 0;
  const elapsedSinceQ=lastQuestionAt? now-lastQuestionAt : elapsedFromStart;
  if(!quizActive && questionPool.length>0 && elapsedSinceQ>=QUESTION_INTERVAL_MS && !hasQuestionBlockOnScreen()){
    const q=SIZE.block; obstacles.push({x:960,y:GROUND_Y-q.h,w:q.w,h:q.h,type:'block'});
  }

  obstacles.forEach(o=>o.x-=speed);
  obstacles=obstacles.filter(o=>o.x>-100);

  for(const o of obstacles){
    if(collide(player,o)){
      if(o.type!=='block'){
        const t=performance.now(); if(t >= invincibleUntil){ onHit(); } return;
      }else{
        paused=true; running=false; quizActive=true;
        obstacles = obstacles.filter(x=>x!==o);
        openQuiz(); return;
      }
    }
  }

  setText("score",score);
  setText("speed",(speed/6).toFixed(1)+"x");
  setText("qleft",questionPool.length);
  setText("lives",lives);

  if(damageTimer>0) damageTimer-=16.66;
}

/* ========================== DRAW ========================= */
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawParallax();

  let imgPlayer=images.player_run1;
  if(player.crouching) imgPlayer=images.player_crouch;
  else if(!player.onGround) imgPlayer=(Math.floor(frame/8)%2===0)?images.player_jump1:images.player_jump2;
  else imgPlayer=(Math.floor(frame/12)%2===0)?images.player_run1:images.player_run2;

  drawSprite(imgPlayer, player.x, player.y-player.h, player.w, player.h);

  for(const o of obstacles){
    const key = images[o.type] ? o.type : 'block';
    drawSprite(images[key], o.x, o.y, o.w, o.h, key==='block');
  }

  if(damageTimer>0){ ctx.fillStyle="rgba(255,60,60,0.25)"; ctx.fillRect(0,0,canvas.width,canvas.height); }
}

function drawSprite(img,x,y,w,h,isQ=false){
  if(img && (img.complete||img.naturalWidth>0)){
    ctx.drawImage(img,0,0,img.naturalWidth||img.width,img.naturalHeight||img.height,x,y,w,h);
  }else{
    ctx.fillStyle=isQ?"#f59e0b":"#22c55e"; ctx.fillRect(x,y,w,h);
  }
}

/* ====================== DAMAGE / LIVES =================== */
function onHit(){
  playSfx('hit');
  if(lives>1){
    lives--;
    invincibleUntil = performance.now() + 1200;
    damageTimer = 300;
    player.vy=0; player.y=GROUND_Y;
    obstacles = obstacles.filter(o => o.x < player.x - 60 || o.x > player.x + 80);
  }else{
    die("Bạn đã hết mạng! Điểm: "+score);
  }
}

/* ============================ QUIZ ======================= */
function openQuiz(){
  currentQuestion = questionPool.shift();
  if(!currentQuestion){ paused=false; running=true; loop(); return; }
  setText("qTitle","🧠 "+currentQuestion.title);
  setText("qBody",currentQuestion.body);
  const box=document.getElementById("qChoices"); box.innerHTML="";
  currentQuestion.choices.forEach((c,i)=>{
    const btn=document.createElement("button");
    btn.textContent=`${String.fromCharCode(65+i)}. ${c}`;
    btn.onclick=()=>answer(i===currentQuestion.correct);
    box.appendChild(btn);
  });
  document.getElementById("overlayQuiz").style.display="grid";
  window.addEventListener("keydown",function keyOnce(e){
    const k=e.key.toLowerCase(); const map={a:0,b:1,c:2,d:3};
    if(map[k]!==undefined) answer(map[k]===currentQuestion.correct);
    if(e.key==="Escape") answer(false);
  },{once:true});
}
function answer(correct){
  document.getElementById("overlayQuiz").style.display="none";
  quizActive=false; lastQuestionAt=performance.now();
  if(correct){
    playSfx("correct"); score+=250;
// Mở NGẪU NHIÊN 1 vị trí trong "INTERNET"
const i = getRandomUnrevealedIndex();
if (i >= 0) { revealed[i] = true; }
const idx = QUESTIONS.indexOf(currentQuestion); if(idx!==-1) QUESTIONS.splice(idx,1);
updateHintHud();
  }else{
    playSfx("wrong"); onHit();
  }
  if(!gameOver){ paused=false; running=true; loop(); }
}

/* ============================ END ======================== */
function die(msg){ gameOver=true; running=false; paused=false; speed=0; player.vy=0; setText("finalText",msg); document.getElementById("overlayGameOver").style.display="grid"; stopBgm(); }

/* =========================== INPUT ======================= */
function jump(){ if(player.onGround){ player.vy=JUMP_VELOCITY; player.onGround=false; playSfx('jump'); } }
function setCrouch(v){ player.crouching=!!v; }
window.addEventListener("keydown",e=>{
  if(gameOver && e.code==="KeyR"){ restart(); return; }
  if(e.code==="KeyW" || e.code==="Space") jump();
  if(e.code==="KeyS") setCrouch(true);
  if(e.code==="KeyP"){ if(!running||gameOver) return; paused=!paused; if(!paused) loop(); }
  if(e.code==="KeyR") restart();
});
window.addEventListener("keyup",e=>{ if(e.code==="KeyS") setCrouch(false); });

/* ============================ UTILS ====================== */
function collide(a,b){ const ax=a.x, ay=a.y-a.h, aw=a.w, ah=a.h; return ax<b.x+b.w && ax+aw>b.x && ay<b.y+b.h && ay+ah>b.y; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
function hasQuestionBlockOnScreen(){ return obstacles.some(o=>o.type==='block'); }
function setText(id,val){ const el=document.getElementById(id); if(el) el.textContent=val; }
function updateHintHud(){
  if(!hintEl) return;
  let out = "";
  for (let i = 0; i < WORD.length; i++){
    out += revealed[i] ? WORD[i] : "_";
  }
  hintEl.textContent = out;
}

/* ====================== START / RESTART =================== */
function start(){ document.getElementById("overlayStart").style.display="none"; if(running) return; running=true; if(startTime===null) startTime=performance.now(); initTileLayers(); if(bgmEnabled&&!muted) startBgm(); loop(); }
function restart(){ location.reload(); }

// UI binds
['startPlay','btnStart'].forEach(id=>{ const el=document.getElementById(id); if(el) el.onclick=start; });
const bPause=document.getElementById('btnPause'); if(bPause) bPause.onclick=()=>{ if(!running||gameOver) return; paused=!paused; if(!paused) loop(); };
const bRestart=document.getElementById('btnRestart'); if(bRestart) bRestart.onclick=restart;
const bAgain=document.getElementById('playAgain'); if(bAgain) bAgain.onclick=restart;

// Audio UI
const tMute=document.getElementById('toggleMute'); if(tMute) tMute.onclick=()=>{ muted=!muted; tMute.textContent = muted?'🔈':'🔊'; if(muted) stopBgm(); else if(running&&bgmEnabled) startBgm(); };
const vol=document.getElementById('vol'); if(vol) vol.oninput=()=>{ masterVolume=parseFloat(vol.value||"0.6"); if(!muted) bgm.volume=masterVolume*0.5; };
const bgmC=document.getElementById('bgm'); if(bgmC) bgmC.onchange=()=>{ bgmEnabled=bgmC.checked; if(!bgmEnabled) stopBgm(); else if(running&&!muted) startBgm(); };
