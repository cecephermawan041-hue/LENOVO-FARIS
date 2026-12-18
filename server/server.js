const http=require('http');const WebSocket=require('ws');const crypto=require('crypto');
const PORT=process.env.PORT||8080, MAX=22, rooms=new Map();
const server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,service:'lenovo-faris'}));}res.writeHead(200);res.end('LENOVO FARIS prototype server');});
const wss=new WebSocket.Server({server});
function room(){let r=rooms.get('public');if(!r){r={players:new Map(),ball:{x:0,z:0,vx:0,vz:0},score:{home:0,away:0},started:Date.now()};rooms.set('public',r)}return r}
wss.on('connection',ws=>{const r=room();if(r.players.size>=MAX){ws.close(1013,'Room full');return}
const id=crypto.randomUUID(),slot=Array.from({length:MAX},(_,i)=>i).find(i=>![...r.players.values()].some(p=>p.slot===i));
const p={id,slot,name:'Player',x:(slot%4-1.5)*2,z:slot<11?-8:8,team:slot<11?'home':'away',ws,input:{x:0,z:0},bot:false,last:Date.now()};
r.players.set(id,p);ws.send(JSON.stringify({type:'welcome',playerId:id,roomId:'public',slot}));
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m.type!=='string')return;
if(m.type==='input'){p.input={x:Math.max(-1,Math.min(1,Number(m.x)||0)),z:Math.max(-1,Math.min(1,Number(m.z)||0))};}
if(m.type==='pass'||m.type==='shoot'||m.type==='tackle'){const dx=r.ball.x-p.x,dz=r.ball.z-p.z;if(Math.hypot(dx,dz)<2.5){if(m.type==='shoot'){r.ball.vx=dx*.7+(p.team==='home'?0.5:-0.5);r.ball.vz=dz*.7+(p.team==='home'?1:-1)}else if(m.type==='pass'){r.ball.vx=(p.team==='home'?1:-1)*2;r.ball.vz=0}else{r.ball.vx=0;r.ball.vz=0}}}
});
ws.on('close',()=>r.players.delete(id));
});
setInterval(()=>{for(const r of rooms.values()){
for(const p of r.players.values()){p.x=Math.max(-8.4,Math.min(8.4,p.x+p.input.x*.12));p.z=Math.max(-14.4,Math.min(14.4,p.z+p.input.z*.12))}
r.ball.x+=r.ball.vx*.05;r.ball.z+=r.ball.vz*.05;r.ball.vx*=.985;r.ball.vz*=.985;
if(Math.abs(r.ball.z)>15){if(r.ball.z<0)r.score.away++;else r.score.home++;r.ball={x:0,z:0,vx:0,vz:0}}
const state=JSON.stringify({type:'state',players:[...r.players.values()].map(p=>({slot:p.slot,x:p.x,z:p.z,team:p.team})),ball:r.ball,score:r.score});
for(const p of r.players.values())if(p.ws.readyState===WebSocket.OPEN)p.ws.send(state);
}},50);
server.listen(PORT,()=>console.log('LENOVO FARIS server listening on '+PORT));
