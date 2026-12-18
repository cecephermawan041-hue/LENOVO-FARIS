(() => {
const SERVER_URL = "wss://YOUR-RENDER-SERVICE.onrender.com"; // Replace after deployment
const host=document.getElementById('game');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x79b7d7);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,1000);
camera.position.set(0,23,27); camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x315b35,2));
const sun=new THREE.DirectionalLight(0xffffff,1.4); sun.position.set(8,20,10); scene.add(sun);
const field=new THREE.Mesh(new THREE.PlaneGeometry(18,30),new THREE.MeshStandardMaterial({color:0x238447}));field.rotation.x=-Math.PI/2;scene.add(field);
const lineMat=new THREE.LineBasicMaterial({color:0xffffff});
function line(points){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],.03,p[1])));scene.add(new THREE.Line(g,lineMat))}
line([[-9,-15],[9,-15],[9,15],[-9,15],[-9,-15]]);line([[-9,0],[9,0]]);
const players=[];
for(let i=0;i<22;i++){let team=i<11?0:1;let x=(i%4-1.5)*3.5,z=team===0?-7+(i%3)*2:7-(i%3)*2;
 const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.8,4,8),new THREE.MeshStandardMaterial({color:team?0xe34b3b:0x2877ff}));
 mesh.position.set(x,.85,z);scene.add(mesh);players.push({mesh,id:i});}
const ball=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshStandardMaterial({color:0xffffff}));ball.position.set(0,.3,0);scene.add(ball);
let ws=null, myId=null, input={x:0,z:0}; const status=document.getElementById('status');
function connect(){try{ws=new WebSocket(SERVER_URL);ws.onopen=()=>{status.textContent='CONNECTING';ws.send(JSON.stringify({type:'join',name:'Player'}));};ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
 if(m.type==='welcome'){myId=m.playerId;status.textContent='ONLINE / ROOM '+m.roomId}
 if(m.type==='state'){document.getElementById('score').textContent=m.score.home+' - '+m.score.away;
 (m.players||[]).forEach(p=>{if(players[p.slot]){players[p.slot].mesh.position.x=p.x;players[p.slot].mesh.position.z=p.z;}});
 if(m.ball){ball.position.set(m.ball.x,.3,m.ball.z)}
 }};ws.onclose=()=>status.textContent='OFFLINE DEMO';}catch(e){status.textContent='OFFLINE DEMO'}}
function send(type,extra={}){if(ws&&ws.readyState===1)ws.send(JSON.stringify({type,...extra}))}
let active=false;const stick=document.getElementById('stick');
stick.addEventListener('pointerdown',e=>{active=true;stick.setPointerCapture(e.pointerId);});
stick.addEventListener('pointermove',e=>{if(!active)return;let r=stick.getBoundingClientRect();input.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width/2)));input.z=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height/2)));});
stick.addEventListener('pointerup',()=>{active=false;input={x:0,z:0};});
document.getElementById('pass').onclick=()=>send('pass');document.getElementById('shoot').onclick=()=>send('shoot');document.getElementById('tackle').onclick=()=>send('tackle');
setInterval(()=>send('input',input),50);
function animate(){requestAnimationFrame(animate);renderer.render(scene,camera)}animate();connect();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
})();