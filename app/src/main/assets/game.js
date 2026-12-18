<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>LENOVO-FARIS Alpha 2.0</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#071522;color:white;font-family:Arial;touch-action:none}
#game{position:fixed;inset:0}
canvas{display:block}
button,select{border:1px solid #5de0c9;background:#10384a;color:white;border-radius:10px;padding:11px;font-weight:bold}
button:active{background:#087d70}
#menu{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;background:linear-gradient(140deg,#061323,#075044);padding:15px}
.panel{width:94%;max-width:480px;padding:22px;text-align:center;background:#071a2bea;border:1px solid #42d6c0;border-radius:18px}
h1{font-size:34px;margin:0 0 8px}h1 span{color:#40dfc2}
.menurow{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:13px}
.primary{background:#08aa8d;color:#001b18;min-width:180px}
#hud{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:4;background:#061725dd;padding:9px 12px;border-radius:12px;display:none;gap:9px;align-items:center;font-size:11px;white-space:nowrap}
#score{font-size:20px;font-weight:bold}
#clock{color:#68f5d7;font-weight:bold}
#status{position:fixed;top:65px;left:50%;transform:translateX(-50%);z-index:5;font-size:23px;font-weight:bold;text-shadow:0 3px 7px black;white-space:nowrap}
#radar{position:fixed;right:9px;top:9px;width:105px;height:68px;z-index:4;display:none;background:#087344;border:1px solid white}
#controls{position:fixed;inset:0;z-index:5;display:none;pointer-events:none}
#stick{position:absolute;left:17px;bottom:20px;width:112px;height:112px;border:2px solid #ffffff88;background:#ffffff25;border-radius:50%;pointer-events:auto}
#knob{position:absolute;left:31px;top:31px;width:46px;height:46px;background:#ffffffaa;border:2px solid white;border-radius:50%}
#actions{position:absolute;right:10px;bottom:12px;width:200px;height:180px;pointer-events:none}
.act{position:absolute;width:59px;height:51px;border-radius:50%;font-size:10px;padding:3px;pointer-events:auto}
#shoot{right:0;bottom:12px;width:70px;height:64px;background:#a82e27}
#pass{right:82px;bottom:10px}
#through{right:0;bottom:88px}
#lob{right:88px;bottom:87px}
#sprint{position:absolute;left:137px;bottom:25px;pointer-events:auto}
#tackle{right:150px;bottom:23px}
#press{right:79px;bottom:23px}
#clear{right:0;bottom:23px}
#power{position:absolute;right:20px;bottom:184px;width:135px;height:9px;background:#ffffff55;display:none}
#powerFill{height:100%;width:0;background:#ffcf46}
#back{position:fixed;top:9px;left:9px;z-index:8;display:none}
#goalflash{position:fixed;inset:0;z-index:7;display:none;align-items:center;justify-content:center;font-size:clamp(45px,12vw,80px);font-weight:1000;color:#ffe56d;text-shadow:0 5px 0 #b72c17;pointer-events:none}
small{color:#a8c4cf;line-height:1.5}
</style>
</head>
<body>
<div id="game"></div>

<div id="menu">
 <div class="panel">
  <h1>LENOVO-<span>FARIS</span></h1>
  <p>ORIGINAL 3D FOOTBALL</p>
  <div class="menurow">
   <button class="primary" id="kick">KICK OFF</button>
  </div>
  <div class="menurow">
   <label>FORMASI<br>
    <select id="formation">
     <option>4-3-3</option>
     <option>4-4-2</option>
     <option>3-5-2</option>
    </select>
   </label>
   <label>TIM<br>
    <select id="team">
     <option value="blue">AURORA FC</option>
     <option value="red">CRIMSON FC</option>
    </select>
   </label>
  </div>
  <button id="controlInfo">PENGATURAN KONTROL</button>
  <p><small>Alpha 2.0 — Prototype sepak bola 3D original.<br>Memerlukan internet untuk memuat Three.js.</small></p>
 </div>
</div>

<div id="hud">
 <span id="homeName">AURORA FC</span>
 <span id="score">0 - 0</span>
 <span id="awayName">CRIMSON FC</span>
 <span id="clock">06:00</span>
 <span id="half">BABAK 1</span>
</div>
<canvas id="radar" width="220" height="140"></canvas>
<div id="status"></div>
<div id="goalflash">GOOOOAL!</div>
<button id="back">MENU</button>

<div id="controls">
 <div id="stick"><div id="knob"></div></div>
 <button id="sprint">SPRINT</button>
 <div id="actions">
  <div id="power"><div id="powerFill"></div></div>
  <button class="act" id="shoot">SHOOT</button>
  <button class="act" id="pass">PASS</button>
  <button class="act" id="through">THROUGH</button>
  <button class="act" id="lob">LOB</button>
  <button class="act" id="tackle">TACKLE</button>
  <button class="act" id="press">PRESS</button>
  <button class="act" id="clear">GK/CLEAR</button>
 </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>
<script>
(()=>{
"use strict";
const $=id=>document.getElementById(id);
if(!window.THREE){$("status").textContent="THREE.JS GAGAL DIMUAT - PERIKSA INTERNET";return;}

let scene,camera,renderer,ball;
let players=[],blue=[],red=[],active=null;
let running=false,userTeam="blue",formation="4-3-3";
let scoreA=0,scoreB=0,matchTime=0,half=1;
let ballVel=new THREE.Vector3();
let joystick={x:0,y:0};
let sprint=false,press=false,shootHeld=false,shootStart=0;
let lastTime=0,goalPause=0,goalLock=false;
let audio=null;

const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
const grass=mat(0x167b43),lineMat=mat(0xffffff);
const blueShirt=mat(0x176bd1),redShirt=mat(0xd93636);
const blueShort=mat(0x102c66),redShort=mat(0x7d151b);
const skin=mat(0xd9a47b),black=mat(0x111820);

function init(){
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x8fc6df);
 scene.fog=new THREE.Fog(0x8fc6df,85,150);

 camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,200);
 renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
 renderer.setSize(innerWidth,innerHeight);
 $("game").appendChild(renderer.domElement);

 scene.add(new THREE.HemisphereLight(0xffffff,0x365b3a,1.5));
 const sun=new THREE.DirectionalLight(0xffffff,1);
 sun.position.set(-25,55,25);
 scene.add(sun);

 createField();
 createBall();
 createTeams();

 camera.position.set(0,23,34);
 camera.lookAt(0,0,0);
 addEventListener("resize",resize);
 animate();
}

function resize(){
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
}

function createField(){
 const field=new THREE.Mesh(new THREE.PlaneGeometry(52,32),grass);
 field.rotation.x=-Math.PI/2;
 field.position.y=-.08;
 scene.add(field);

 function line(x,z,w,d){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),lineMat);
  m.rotation.x=-Math.PI/2;
  m.position.set(x,.01,z);
  scene.add(m);
 }
 line(0,0,.12,32);
 line(0,-15,52,.12);
 line(0,15,52,.12);
 line(-25,0,.12,32);
 line(25,0,.12,32);

 const circle=new THREE.Mesh(new THREE.RingGeometry(4.9,5.05,40),lineMat);
 circle.rotation.x=-Math.PI/2;
 circle.position.y=.012;
 scene.add(circle);

 for(const side of [-1,1]){
  line(side*18,0,.12,8);
  line(side*21.5,-4,7,.12);
  line(side*21.5,4,7,.12);

  for(const z of [-3.6,3.6]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,2.5,7),lineMat);
   post.position.set(side*25,1.25,z);
   scene.add(post);
  }
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,7.2,7),lineMat);
  bar.rotation.x=Math.PI/2;
  bar.position.set(side*25,2.5,0);
  scene.add(bar);
 }
}

function createBall(){
 ball=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),mat(0xffffff));
 ball.position.set(0,.4,0);
 scene.add(ball);
}

function makePlayer(team,num){
 const group=new THREE.Group();
 const shirt=team==="blue"?blueShirt:redShirt;
 const shorts=team==="blue"?blueShort:redShort;

 const body=new THREE.Mesh(new THREE.CylinderGeometry(.43,.5,1.05,7),shirt);
 body.position.y=1.25;
 group.add(body);

 const head=new THREE.Mesh(new THREE.SphereGeometry(.29,8,7),skin);
 head.position.y=2.05;
 group.add(head);

 const shortsMesh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.4,.42,7),shorts);
 shortsMesh.position.y=.55;
 group.add(shortsMesh);

 for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.62,6),skin);
  leg.position.set(side*.2,.18,0);
  group.add(leg);

  const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.38),black);
  boot.position.set(side*.2,-.12,-.09);
  group.add(boot);

  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.11,.12,.68,6),shirt);
  arm.position.set(side*.48,1.25,0);
  arm.rotation.z=side*.18;
  group.add(arm);
 }

 scene.add(group);
 return {group,team,num,home:new THREE.Vector3(),stamina:100,speed:team==="blue"?7:6.7};
}

function formationPositions(team){
 const sign=team==="blue"?-1:1;
 const parts=formation.split("-").map(Number);
 const pos=[{x:sign*-23,z:0}];
 let depth=sign*-14;

 for(const count of parts){
  for(let i=0;i<count;i++){
   pos.push({x:depth,z:(i-(count-1)/2)*8});
  }
  depth+=sign*9;
 }
 return pos.slice(0,11);
}

function createTeams(){
 players.forEach(p=>scene.remove(p.group));
 players=[];blue=[];red=[];

 for(const team of ["blue","red"]){
  const positions=formationPositions(team);
  for(let i=0;i<11;i++){
   const p=makePlayer(team,i+1);
   const v=positions[i]||{x:0,z:0};
   p.home.set(v.x,0,v.z);
   p.group.position.copy(p.home);
   players.push(p);
   (team==="blue"?blue:red).push(p);
  }
 }
 active=myPlayers()[8];
}

function myPlayers(){return userTeam==="blue"?blue:red;}
function enemyPlayers(){return userTeam==="blue"?red:blue;}

function nearestPlayer(team){
 const list=team==="blue"?blue:red;
 let best=list[1],dist=Infinity;
 for(const p of list){
  if(p.num===1)continue;
  const d=p.group.position.distanceToSquared(ball.position);
  if(d<dist){dist=d;best=p;}
 }
 return best;
}

function moveToward(p,target,dt,mult=1){
 const dx=target.x-p.group.position.x;
 const dz=target.z-p.group.position.z;
 const len=Math.hypot(dx,dz);
 if(len<.05)return;

 let speed=p.speed*mult;
 if(p===active&&sprint&&p.stamina>0){
  speed*=1.45;
  p.stamina=Math.max(0,p.stamina-22*dt);
 }else{
  p.stamina=Math.min(100,p.stamina+8*dt);
 }
 p.group.position.x+=dx/len*speed*dt;
 p.group.position.z+=dz/len*speed*dt;
 p.group.rotation.y=Math.atan2(dx,dz);
}

function updatePlayers(dt){
 const near=nearestPlayer(userTeam);
 if(!active||!myPlayers().includes(active))active=near;
 if(near&&active&&near.group.position.distanceTo(ball.position)+2<
 active.group.position.distanceTo(ball.position))active=near;

 if(active){
  const target=new THREE.Vector3(
   active.group.position.x+joystick.x*8,
   0,
   active.group.position.z+joystick.y*8
  );
  moveToward(active,target,dt);

  if(active.group.position.distanceTo(ball.position)<1.7){
   ballVel.x+=joystick.x*1.5;
   ballVel.z+=joystick.y*1.5;
  }
 }

 for(const p of myPlayers()){
  if(p===active||p.num===1)continue;
  const target=p.home.clone();
  const dir=userTeam==="blue"?1:-1;
  target.x+=ball.position.x*.16*dir;
  target.z+=(ball.position.z-p.home.z)*.12;
  moveToward(p,target,dt,.8);
 }

 for(const p of enemyPlayers()){
  if(p.num===1)continue;
  const target=p.home.clone();
  if(p.group.position.distanceTo(ball.position)<14||p.num===9){
   target.lerp(ball.position,.48);
  }else{
   target.x+=(ball.position.x-p.home.x)*.12;
  }
  moveToward(p,target,dt,.83);
 }

 for(const [team,gk] of [["blue",blue[0]],["red",red[0]]]){
  const gx=team==="blue"?-23:23;
  const target=new THREE.Vector3(gx,0,Math.max(-3.5,Math.min(3.5,ball.position.z*.3)));
  moveToward(gk,target,dt,.65);
  if(Math.abs(ball.position.x-gx)<1.7&&Math.abs(ball.position.z)<4&&ball.position.y<2){
   ballVel.x=team==="blue"?9:-9;
   ballVel.y=4;
  }
 }
}

function passBall(through=false,lob=false){
 if(!running||!active)return;
 const mates=myPlayers().filter(p=>p!==active&&p.num!==1);
 mates.sort((a,b)=>a.group.position.distanceToSquared(active.group.position)-b.group.position.distanceToSquared(active.group.position));
 const mate=mates[0];
 let target=mate?mate.group.position.clone():new THREE.Vector3(0,0,0);
 if(through)target.x+=userTeam==="blue"?8:-8;
 let dir=target.sub(ball.position);
 if(dir.length()<.1)dir.set(userTeam==="blue"?1:-1,0,0);
 dir.y=lob?.45:0;
 dir.normalize();
 ballVel.copy(dir).multiplyScalar(lob?15:19);
 if(lob)ballVel.y=7;
 tone(260,.08);
}

function shoot(power){
 if(!running||!active)return;
 const goalX=userTeam==="blue"?25:-25;
 const dir=new THREE.Vector3(goalX-ball.position.x,-.02,-ball.position.z+(Math.random()-.5)*2);
 dir.y=.08+power*.12;
 dir.normalize();
 ballVel.copy(dir).multiplyScalar(13+power*21);
 tone(120,.12);
}

function tackle(){
 if(!running||!active)return;
 const enemy=enemyPlayers().filter(p=>p.num!==1)
 .sort((a,b)=>a.group.position.distanceToSquared(active.group.position)-b.group.position.distanceToSquared(active.group.position))[0];

 if(enemy&&enemy.group.position.distanceTo(active.group.position)<2.8){
  if(Math.random()<.65){
   ball.position.copy(enemy.group.position);
   ball.position.y=.4;
   ballVel.set(0,0,0);
   $("status").textContent="BOLA DIREBUT!";
  }else{
   $("status").textContent="PELANGGARAN!";
  }
  setTimeout(()=>$("status").textContent="",900);
 }
}

function tone(freq,duration){
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  const o=audio.createOscillator();
  const g=audio.createGain();
  o.frequency.value=freq;
  g.gain.value=.035;
  o.connect(g);g.connect(audio.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
  o.stop(audio.currentTime+duration);
 }catch(e){}
}

function resetPositions(){
 for(const p of players){
  p.group.position.copy(p.home);
  p.stamina=100;
 }
 ball.position.set(0,.4,0);
 ballVel.set(0,0,0);
 active=nearestPlayer(userTeam);
}

function goal(team){
 if(goalLock)return;
 goalLock=true;
 goalPause=2.5;
 if(team==="blue")scoreA++;
 else scoreB++;
 $("score").textContent=scoreA+" - "+scoreB;
 $("goalflash").style.display="flex";
 tone(700,.35);
 setTimeout(()=>$("goalflash").style.display="none",1600);
 setTimeout(()=>{
  resetPositions();
  goalPause=0;
  goalLock=false;
 },2500);
}

function formatTime(s){
 const n=Math.max(0,Math.floor(s));
 return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
}

function updateCamera(dt){
 const target=new THREE.Vector3(
  ball.position.x+(userTeam==="blue"?-3:3),
  17,
  ball.position.z+23
 );
 camera.position.lerp(target,1-Math.pow(.001,dt));
 camera.lookAt(ball.position.x,0,ball.position.z);
}

function drawRadar(){
 const c=$("radar").getContext("2d");
 c.clearRect(0,0,220,140);
 c.fillStyle="#087344";c.fillRect(0,0,220,140);
 c.strokeStyle="white";c.strokeRect(2,2,216,136);
 c.beginPath();c.moveTo(110,2);c.lineTo(110,138);c.stroke();

 for(const p of players){
  c.fillStyle=p.team==="blue"?"#58b5ff":"#ff6868";
  c.beginPath();
  c.arc(110+p.group.position.x*4,70+p.group.position.z*4,3,0,Math.PI*2);
  c.fill();
 }
 c.fillStyle="white";
 c.beginPath();
 c.arc(110+ball.position.x*4,70+ball.position.z*4,3,0,Math.PI*2);
 c.fill();
}

function update(dt){
 if(!running)return;
 if(goalPause>0)return;

 matchTime+=dt;
 if(matchTime>=180&&half===1){
  half=2;
  matchTime=180;
  resetPositions();
  $("status").textContent="BABAK KEDUA DIMULAI";
  setTimeout(()=>$("status").textContent="",1800);
 }
 if(matchTime>=360){
  running=false;
  $("status").textContent="PERTANDINGAN SELESAI";
  return;
 }

 $("clock").textContent=formatTime(360-matchTime);
 $("half").textContent=half===1?"BABAK 1":"BABAK 2";

 updatePlayers(dt);

 if(press&&active){
  const enemy=enemyPlayers().filter(p=>p.num!==1)
  .sort((a,b)=>a.group.position.distanceToSquared(active.group.position)-b.group.position.distanceToSquared(active.group.position))[0];
  if(enemy)moveToward(active,enemy.group.position,dt,1.3);
 }

 // Fisika bola
 ballVel.y-=18*dt;
 ball.position.addScaledVector(ballVel,dt);

 if(ball.position.y<.38){
  ball.position.y=.38;
  if(ballVel.y< -1)ballVel.y*=-.42;
  else ballVel.y=0;
  ballVel.x*=Math.pow(.985,dt*60);
  ballVel.z*=Math.pow(.985,dt*60);
 }

 if(ball.position.z<-15.7||ball.position.z>15.7){
  ball.position.z=Math.max(-15.7,Math.min(15.7,ball.position.z));
  ballVel.z*=-.65;
 }

 if(Math.abs(ball.position.x)>25.3){
  const side=ball.position.x>0?1:-1;
  if(Math.abs(ball.position.z)<3.7&&ball.position.y<2.7){
   goal(side===1?"blue":"red");
  }else{
   ball.position.x=Math.sign(ball.position.x)*25.3;
   ballVel.x*=-.7;
  }
 }

 // Benturan tiang dan mistar sederhana
 for(const z of [-3.6,3.6]){
  if(Math.abs(ball.position.x)>24.6&&Math.abs(ball.position.z-z)<.45){
   ballVel.x*=-.75;
   ballVel.z*=-.7;
  }
 }
 if(ball.position.y>2.5&&Math.abs(ball.position.x)>24.5&&Math.abs(ball.position.z)<3.8){
  ball.position.y=2.5;
  ballVel.y*=-.7;
 }

 ballVel.multiplyScalar(Math.pow(.997,dt*60));
 ball.rotation.x+=ballVel.z*dt;
 ball.rotation.z-=ballVel.x*dt;

 updateCamera(dt);
 drawRadar();
}

function animate(now=0){
 requestAnimationFrame(animate);
 const dt=Math.min(.035,(now-lastTime)/1000||.016);
 lastTime=now;
 update(dt);
 renderer.render(scene,camera);
}

function startGame(){
 if(!scene)init();
 formation=$("formation").value;
 userTeam=$("team").value;
 createTeams();
 scoreA=0;scoreB=0;matchTime=0;half=1;
 goalPause=0;goalLock=false;
 resetPositions();

 $("score").textContent="0 - 0";
 $("clock").textContent="06:00";
 $("homeName").textContent=userTeam==="blue"?"AURORA FC":"CRIMSON FC";
 $("awayName").textContent=userTeam==="blue"?"CRIMSON FC":"AURORA FC";

 $("menu").style.display="none";
 $("hud").style.display="flex";
 $("radar").style.display="block";
 $("controls").style.display="block";
 $("back").style.display="block";
 $("status").textContent="KICK OFF!";
 running=true;
 setTimeout(()=>$("status").textContent="",1200);
}

$("kick").onclick=startGame;
$("back").onclick=()=>{
 running=false;
 $("menu").style.display="flex";
 $("hud").style.display="none";
 $("radar").style.display="none";
 $("controls").style.display="none";
 $("back").style.display="none";
 $("status").textContent="";
};
$("controlInfo").onclick=()=>{
 alert("Joystick: bergerak. SPRINT: lari cepat. PASS: umpan. THROUGH: umpan terobosan. LOB: umpan lambung. Tahan SHOOT untuk mengisi power. TACKLE: rebut bola. PRESS: tekan lawan. GK/CLEAR: sapu bola.");
};

// Tombol tahan
function hold(id,down,up){
 const el=$(id);
 el.addEventListener("pointerdown",e=>{
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  down();
 });
 ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>{
  el.addEventListener(ev,()=>up());
 });
}

hold("sprint",()=>sprint=true,()=>sprint=false);
hold("shoot",()=>{
 shootHeld=true;
 shootStart=performance.now();
 $("power").style.display="block";
},()=>{
 if(shootHeld){
  const power=Math.min(1,(performance.now()-shootStart)/1300);
  shoot(power);
  shootHeld=false;
  $("power").style.display="none";
  $("powerFill").style.width="0%";
 }
});

$("pass").onclick=()=>passBall(false,false);
$("through").onclick=()=>passBall(true,false);
$("lob").onclick=()=>passBall(true,true);
$("tackle").onclick=tackle;
$("press").onclick=()=>{
 press=!press;
 $("press").style.borderColor=press?"#ffe56d":"#5de0c9";
};
$("clear").onclick=()=>{
 if(!running)return;
 ballVel.set(userTeam==="blue"?18:-18,7,(Math.random()-.5)*8);
};

// Joystick touchscreen
const stick=$("stick"),knob=$("knob");
let dragging=false;

function moveStick(e){
 const r=stick.getBoundingClientRect();
 let dx=e.clientX-(r.left+r.width/2);
 let dy=e.clientY-(r.top+r.height/2);
 const max=38,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max;}
 joystick.x=dx/max;
 joystick.y=dy/max;
 knob.style.transform="translate("+dx+"px,"+dy+"px)";
}

stick.addEventListener("pointerdown",e=>{
 dragging=true;
 stick.setPointerCapture(e.pointerId);
 moveStick(e);
});
stick.addEventListener("pointermove",e=>{
 if(dragging)moveStick(e);
});
function stopStick(){
 dragging=false;
 joystick.x=0;joystick.y=0;
 knob.style.transform="tran
