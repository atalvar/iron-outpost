'use strict';
const $=id=>document.getElementById(id), canvas=$('field'),ctx=canvas.getContext('2d');
const W=832,H=608,T=16,C=W/T,R=H/T,dirs=[[0,-1],[1,0],[0,1],[-1,0]],names=['THE OUTPOST','FROST LINE','RUST VALLEY','NIGHT WATCH','RED QUARRY','IRON PASS'],tiers=['I','II','III','IV'];
// Stage-specific environmental art direction, terrain materials, and layout families.
const THEMES=[
 {name:'Industrial outpost',kind:'industrial',floor:['#414b38','#262f27'],grid:'#10191130',noise:['#bac99a18','#070e0928'],brick:['#79503a','#ad7851','#c28e61','#422c25'],steel:['#536763','#899a88','#bac5a5','#293b37'],water:['#1b3d42','#5b9e9d','#a0d4c1'],ice:['#6d9ca3','#a0c4c6','#e1efed'],foliage:['#294731','#4a7240','#688d50','#c0d28b']},
 {name:'Frozen frontier',kind:'snow',floor:['#b8cbd1','#758d9f'],grid:'#263c5124',noise:['#ffffff45','#29485e23'],brick:['#657783','#9caeb8','#e5f2f3','#3d525f'],steel:['#657c8e','#a6c1d0','#f0f8ff','#304e66'],water:['#1b415d','#65adcf','#b0e8ff'],ice:['#79c1d1','#a8deeb','#f1fdff'],foliage:['#37585c','#577e78','#9ebdb7','#e7f6f7']},
 {name:'Desert ruins',kind:'desert',floor:['#b08b53','#765039'],grid:'#49332225',noise:['#f4d18c26','#4a2d1f22'],brick:['#9c633f','#cb945c','#e3b57d','#5f3b2b'],steel:['#76614f','#b7a08a','#e8cbaa','#483e37'],water:['#2d655d','#7dbba5','#d0e9b5'],ice:['#82a7a5','#bbd5d0','#e6efe6'],foliage:['#50673b','#768944','#b4ac5b','#e2d281']},
 {name:'City blackout',kind:'city',floor:['#303946','#1a2636'],grid:'#7a91ad24',noise:['#77899f23','#070f1938'],brick:['#65586e','#8b7b99','#aba0b8','#373548'],steel:['#43556c','#778da5','#b2d8e2','#263444'],water:['#182b4c','#3d77ad','#82b0e7'],ice:['#6b99b6','#a5c4db','#d7ecfa'],foliage:['#223f42','#356458','#507a6e','#88b7a1']},
 {name:'Volcanic quarry',kind:'quarry',floor:['#674034','#382624'],grid:'#d0885422',noise:['#ed9a6326','#130c1238'],brick:['#713a30','#a35e45','#d08760','#402127'],steel:['#665655','#a18a77','#dbb998','#362c2f'],water:['#7d2c22','#e97229','#ffd16b'],ice:['#887e90','#ad9bad','#e8cad4'],foliage:['#4b4534','#736347','#9e8d55','#d1b975']},
 {name:'Alpine forest',kind:'forest',floor:['#355d3e','#1a3630'],grid:'#152b1d32',noise:['#9bb96d25','#08161128'],brick:['#656f54','#8a9270','#b6bb92','#414838'],steel:['#53776e','#88aaa2','#b4cfc5','#2a504a'],water:['#15455a','#4ea2be','#a2d8d1'],ice:['#7daeb0','#a4d5d1','#e4f6df'],foliage:['#153d2a','#2e6a3d','#508a41','#91bb6a']}
];
let theme=THEMES[0],themeIndex=0,spawnedCount=0,upgradeDrops=0,speedDrops=0;
const keys=new Set(), pickups=['upgrade','speed','shield','blast','freeze','life','fortify'],icons={upgrade:'⬆',speed:'»',shield:'◈',blast:'✷',freeze:'ϟ',life:'✚',fortify:'▦'},colors={upgrade:'#f6c465',speed:'#a7e7fa',shield:'#83c8ff',blast:'#ff8a65',freeze:'#8de1dd',life:'#acd87d',fortify:'#f4ad70'};
let mode=1,state='menu',stage=1,grid,players=[],enemies=[],shots=[],items=[],particles=[],pending=0,base,spawnTimer=0,freeze=0,fortify=0,elapsed=0,transition=0,flash=0,clock=0,shake=0,last=0,seed=1,gamepads=[],best=0,soundOn=true,audioCtx=null,lastHud=0,bannerTimer=0,network=null,entitySerial=0,clearTime=null;
try{best=Number(localStorage.getItem('iron-outpost-best')||0);soundOn=localStorage.getItem('iron-outpost-muted')!=='1'}catch(e){}
const BALANCE={coreHealth:6,initialLives:4,firstSpawn:2.4,coreDamageCooldown:.78,spawnShield:3,respawnShield:3.2,upgradeShield:1.15,shieldTime:6,freezeTime:5.5,fortifyTime:9,fortifyRepair:2};
function waveSize(level,playersCount){return Math.min(11+(level-1)*3,35)+(playersCount===2?4:0)}
function activeEnemyLimit(level,playersCount){return Math.min(7,4+Math.floor((level-1)/2))+(playersCount===2?2:0)}
function spawnDelay(level){return Math.max(.95,2.1-(level-1)*.14)}
function enemyPace(level){return Math.min(1.13,.86+(level-1)*.053)}
function enemyFireScale(level){return Math.max(.66,.91-(level-1)*.035)}
function isSupplyCarrier(index,playersCount){
  const needsUpgrade=players.some(p=>!p.dead&&(p.tier<4||(p.speedLevel||0)<3));
  return needsUpgrade&&(playersCount===2?[0,2,4,6].includes(index):[0,3].includes(index))||rand()<.25;
}
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),pad=n=>String(n).padStart(6,'0');
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
// U-shaped masonry perimeter anchored to the southern boundary.
const perimeter=[];
for(let y=32;y<=37;y++)for(let x=22;x<=29;x++){
  if(y<=33||x<=23||x>=28)perimeter.push([x,y]);
}
function buildPerimeter(reinforced=false){
  for(const [x,y] of perimeter){
    if(reinforced){
      // Do not create a wall on top of a tank that entered through a breach.
      if([...players,...enemies].some(t=>!t.dead&&!t.respawn&&Math.abs(t.x-(x*T+T/2))<moveRadius(t)+8&&Math.abs(t.y-(y*T+T/2))<moveRadius(t)+8))continue;
    }
    grid[y][x]=reinforced?2:1;
  }
}
function expireFortification(){
  for(const [x,y] of perimeter)if(grid[y][x]===2)grid[y][x]=1;
}
function setEnvironment(level){themeIndex=(level-1)%THEMES.length;theme=THEMES[themeIndex];$('biome').textContent=theme.name.toUpperCase();buildFloor();}
function makeMap(level){seed=7777+level*29791;grid=Array.from({length:R},()=>Array(C).fill(0));const index=(level-1)%THEMES.length,loop=Math.floor((level-1)/THEMES.length);
function block(x,y,w,h,v){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>0&&i<C-1&&j>0&&j<R-1)grid[j][i]=v}
function clear(x,y,w,h){for(let j=Math.max(0,y);j<Math.min(R,y+h);j++)for(let i=Math.max(0,x);i<Math.min(C,x+w);i++)grid[j][i]=0}
function patches(xs,ys,w,h,steel=.12){for(let y of ys)for(let x of xs){if(rand()<.09)continue;block(x+Math.floor(rand()*2),y,w+Math.floor(rand()*2),h,rand()<steel?2:1)}}
let lanes=[],cross=[],belts=[];
if(index===0){ // Military outpost: staggered ammunition yards and covered approaches.
  patches([3,10,18,29,37,44],[5,11,18,25],4,4,.09);
  block(22,8,8,2,1);block(25,8,2,2,2);block(23,21,5,3,1);block(4,17,5,3,3);block(41,15,7,3,3);block(15,9,4,3,4);block(32,23,4,3,4);block(6,23,4,3,5);
  lanes=[1,14,26,38,49];cross=[15,23];belts=[10,27];
}else if(index===1){ // Snowbound vertical valleys, frozen lakes, and small shelter blocks.
  for(let x of [3,20,36])block(x,4,12,25,5);
  patches([5,12,19,30,38,45],[8,17,25],4,3,.11);
  block(5,14,10,2,3);block(28,20,12,2,3);block(22,5,5,3,2);block(11,25,5,4,4);block(43,5,5,5,4);
  lanes=[4,18,32,46];cross=[12,22];belts=[16,28];
}else if(index===2){ // Sandstone canyon: zigzag walls around a central ruin and oasis.
  patches([4,13,22,32,41],[4,12,21,27],6,4,.07);patches([5,12,19,26,33,40,47],[8,16,24],3,2,.02);
  for(let y=6;y<28;y+=5){block(5,y+2,11,2,1);block(35,y,12,2,1);block(20+(y%3),y,6,2,1)}
  block(21,13,10,6,1);block(23,15,6,2,2);block(6,19,7,4,3);block(8,18,5,2,4);block(42,8,6,4,4);
  lanes=[8,18,34,48];cross=[10,24];belts=[18,29];
}else if(index===3){ // Rectilinear urban blocks, angular alleys, and canals.
  for(let y of [5,13,22])for(let x of [4,14,24,34,44]){block(x,y,7,6,1);block(x+2,y,2,2,2);}
  block(10,6,2,23,3);block(40,5,2,25,3);block(18,19,5,3,4);block(29,9,5,3,4);
  lanes=[6,16,30,46];cross=[10,19,28];belts=[11,28];
}else if(index===4){ // Quarry islands with molten channels and narrow bridges.
  patches([3,11,20,31,40,46],[4,9,18,27],5,4,.12);patches([5,12,19,26,33,40,47],[7,17,28],3,2,.03);
  block(2,13,48,3,3);block(5,24,43,2,3);for(let x of [7,24,43])clear(x,12,4,5);for(let x of [13,29,46])clear(x,23,4,4);
  block(19,5,9,5,2);block(35,19,7,4,1);block(8,27,6,3,4);block(39,7,4,3,4);
  lanes=[7,14,25,30,44,47];cross=[11,20];belts=[8,22];
}else{ // Alpine pass: forest glades, branching streams, stone checkpoints.
  for(let y of [5,13,21])for(let x of [4,17,30,43])block(x,y,8,6,4);
  patches([6,14,25,36,45],[8,16,26],4,3,.14);
  for(let y=4;y<30;y+=5)block(11+Math.floor(y/5)*3,y,3,5,3);
  block(28,11,7,2,1);block(18,23,7,3,1);block(39,5,5,4,5);block(5,24,4,4,5);
  lanes=[6,20,34,47];cross=[12,22];belts=[9,27];
}
// All map families have wide tank-sized corridors, but masonry belts must be breached.
for(let y=0;y<4;y++)grid[y].fill(0);for(let y=31;y<R;y++)grid[y].fill(0);
for(let x of lanes)for(let y=4;y<31;y++)for(let i=x;i<x+2;i++)if(grid[y][i]!==4&&grid[y][i]!==5)grid[y][i]=0;
for(let y of cross)for(let j=y;j<y+2;j++)for(let x=2;x<C-2;x++)if([1,2,3].includes(grid[j][x]))grid[j][x]=0;
for(let [n,y] of belts.entries()){block(1,y,50,1,1);for(let x=4+(level+n)%4;x<48;x+=9)block(x,y+1,3,1,1);}
// Repeat environments get a seeded layout variation without closing the guaranteed lanes.
if(loop)for(let x of [5,18,31,44])block(x,6+(loop*3+x)%20,3,2,1);
block(5,33,7,3,1);block(39,33,7,3,1);if(index===1||index===5)block(13,32,3,3,5);else block(13,32,3,3,4);block(35,32,3,3,4);
block(3,29,8,2,1);block(13,29,5,2,1);block(34,29,6,2,1);block(42,29,7,2,1);
buildPerimeter();base={x:416,y:H-24,hp:BALANCE.coreHealth,max:BALANCE.coreHealth,hitCooldown:0};setEnvironment(level);
}
function newPlayer(i,old){return {id:i,x:i===1?310:522,y:H-34,dir:0,team:'player',color:i===1?'#e1bd64':'#77c3d6',hp:1,lives:old?old.lives:BALANCE.initialLives,tier:old?old.tier:1,speedLevel:old?.speedLevel||0,score:old?old.score:0,cd:0,shield:BALANCE.spawnShield,upgradeFx:0,dead:old?old.lives<=0:false,respawn:0,move:0,walk:0}}
function setStage(n,carry=false){stage=n;let old=players;makeMap(n);players=Array.from({length:mode},(_,i)=>newPlayer(i+1,carry?old[i]:null));if(carry&&players.every(p=>p.dead)){players[0].lives=1;players[0].dead=false;}enemies=[];shots=[];items=[];particles=[];pending=waveSize(stage,mode);spawnedCount=0;upgradeDrops=0;speedDrops=0;spawnTimer=BALANCE.firstSpawn;freeze=0;fortify=0;transition=0;elapsed=0;clearTime=null;flash=0;shake=0;updateHUD(true);showBanner(`SECTOR ${String(stage).padStart(2,'0')} · ${names[(stage-1)%names.length]}`,2.2);sfx('start')}
function start(m){mode=m===2&&network?.role==='host'?2:1;state='playing';keys.clear();soundEvents=[];audioInit();setStage(1);$('overlay').classList.add('hidden');$('pause').disabled=false;$('restart').disabled=false;$('pause').innerHTML='Ⅱ <span>Pause</span>';}
// Original low-resolution arcade synthesis. No recordings or game audio are imported.
// Each effect uses clocked pulse waves and a deterministic shift-register noise channel.
const CHIP_RATE=22050;
const CHIP_EFFECTS={
  // seconds, pulse start/end Hz, noise start/end Hz, pulse/noise mix, duty
  shoot:[[.038,1120,540,4700,2900,.64,.34,.25],[.072,390,125,2300,850,.30,.68,.125]],
  enemyShoot:[[.032,710,400,3200,2200,.38,.40,.25],[.067,320,115,1800,680,.20,.55,.125]],
  brick:[[.028,185,132,3400,2000,.20,.87,.5],[.085,118,65,1230,510,.10,.55,.25]],
  steel:[[.033,1820,1020,5200,3100,.74,.18,.125],[.077,880,380,1950,900,.34,.20,.25]],
  hit:[[.036,620,370,3500,1800,.57,.45,.25],[.055,250,115,1500,650,.25,.30,.125]],
  boom:[[.045,117,82,6300,3700,.24,.93,.5],[.128,88,45,3000,1150,.19,.88,.25],[.215,59,25,980,240,.12,.58,.5]],
  coreBoom:[[.065,95,60,5100,2400,.26,.95,.5],[.195,63,34,2200,740,.22,.85,.25],[.28,41,20,600,170,.10,.61,.5]],
  pickup:[[.064,740,1130,0,0,.71,0,.25],[.035,0,0,0,0,0,0,.5],[.118,1510,1810,0,0,.64,0,.125]],
  supply:[[.06,480,810,0,0,.49,0,.25],[.065,1010,690,0,0,.29,0,.125]],
  shield:[[.055,1320,455,4400,2000,.63,.24,.125],[.09,780,360,0,0,.29,0,.25]],
  deflect:[[.035,1500,820,3200,2400,.54,.27,.25],[.065,610,290,0,0,.25,0,.125]],
  start:[[.13,440,440,0,0,.72,0,.25],[.08,0,0,0,0,0,0,.5],[.13,523.25,523.25,0,0,.66,0,.25],[.25,698.46,698.46,0,0,.72,0,.25],[.1,659.25,659.25,0,0,.58,0,.25],[.09,0,0,0,0,0,0,.5],[.13,493.88,493.88,0,0,.68,0,.25],[.36,880,880,0,0,.72,0,.25]],
  respawn:[[.095,240,640,1500,3000,.45,.28,.25],[.055,740,980,0,0,.32,0,.125]],
  clear:[[.09,690,1180,0,0,.55,0,.25],[.11,1180,1740,0,0,.44,0,.125]],
  fail:[[.13,310,130,500,300,.48,.20,.25],[.22,105,42,270,120,.35,.15,.5]]
};
const CHIP_GAINS={shoot:.24,enemyShoot:.12,brick:.19,steel:.19,hit:.17,boom:.30,coreBoom:.36,pickup:.26,supply:.13,shield:.17,deflect:.14,start:.34,respawn:.17,clear:.23,fail:.24};
let chipBus=null,chipEngine=null,chipEngineGain=null,chipBuffers=new Map(),chipLast=new Map(),soundSerial=0,soundEvents=[];
function chipWave(segments){
  const count=segments.reduce((n,s)=>n+Math.round(s[0]*CHIP_RATE),0),samples=new Float32Array(count);
  let index=0,phase=0,noisePhase=0,reg=0x5ca7,filtered=0;
  for(const [duration,f0,f1,n0,n1,pulse,noise,duty] of segments){
    const len=Math.round(duration*CHIP_RATE);
    for(let i=0;i<len;i++){
      const progress=i/Math.max(1,len-1),step=Math.floor(progress*24)/24;
      const hz=f0+(f1-f0)*step,nhz=n0+(n1-n0)*step;
      phase=(phase+hz/CHIP_RATE)%1;
      noisePhase+=nhz/CHIP_RATE;
      while(noisePhase>=1){reg=(reg>>1)|(((reg^(reg>>1)^(reg>>4)^(reg>>7))&1)<<15);noisePhase--;}
      const env=Math.min(1,i/36,(len-i-1)/54)*Math.pow(1-progress,.65);
      const raw=(pulse*(phase<duty?1-duty:-duty)*1.6+noise*(reg&1?1:-1))*env;
      // Quantized DAC-like texture with gentle low-pass smoothing to avoid piercing highs.
      const level=Math.round(raw*24)/24;filtered+=(level-filtered)*.52;samples[index++]=filtered*.82;
    }
  }
  return samples;
}
function chipStageWave(){const lead=chipWave(CHIP_EFFECTS.start),bass=chipWave([[.21,220,220,0,0,.48,0,.5],[.13,261.63,261.63,0,0,.42,0,.5],[.35,174.61,174.61,0,0,.47,0,.5],[.09,0,0,0,0,0,0,.5],[.13,246.94,246.94,0,0,.44,0,.5],[.36,220,220,0,0,.49,0,.5]]);return lead.map((v,i)=>v*.8+(bass[i]||0)*.35)}
function chipMotorWave(){
  const samples=new Float32Array(Math.round(.4*CHIP_RATE));
  let reg=0x3e51,jitter=0,lp=0;
  for(let i=0;i<samples.length;i++){
    if(i%48===0){reg=(reg>>1)|(((reg^(reg>>1)^(reg>>4)^(reg>>7))&1)<<15);jitter=(reg&1?1:-1)*.12;}
    const t=i/CHIP_RATE,raw=(t*65%1<.37?.57:-.34)+(t*130%1<.25?.19:-.07)+jitter;
    lp+=(raw-lp)*.17;samples[i]=Math.round(lp*20)/20;
  }
  // Seamless low motor loop; blend a few samples at the loop seam.
  for(let i=0;i<44;i++)samples[samples.length-44+i]=samples[samples.length-44+i]*(1-i/43)+samples[0]*(i/43);
  return samples;
}
function makeChipBuffer(samples){const b=audioCtx.createBuffer(1,samples.length,CHIP_RATE);b.getChannelData(0).set(samples);return b}
function audioInit(){if(!soundOn)return;try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
  if(!chipBus){
    chipBus=audioCtx.createGain();chipBus.gain.value=.78;
    const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=14;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.095;chipBus.connect(limiter);limiter.connect(audioCtx.destination);
    for(const [type,segments] of Object.entries(CHIP_EFFECTS))chipBuffers.set(type,makeChipBuffer(type==='start'?chipStageWave():chipWave(segments)));
    chipEngine=audioCtx.createBufferSource();chipEngine.buffer=makeChipBuffer(chipMotorWave());chipEngine.loop=true;chipEngineGain=audioCtx.createGain();chipEngineGain.gain.value=0;chipEngine.connect(chipEngineGain);chipEngineGain.connect(chipBus);chipEngine.start();
  }
  audioCtx.resume().catch(()=>{});
}catch{}}
function playSfx(type){
  if(!soundOn||!audioCtx||!chipBus||!chipBuffers.has(type))return;
  try{
    const t=audioCtx.currentTime,last=chipLast.get(type)??-Infinity;
    if(type!=='pickup'&&t-last<.024)return;chipLast.set(type,t);
    const src=audioCtx.createBufferSource(),gain=audioCtx.createGain();src.buffer=chipBuffers.get(type);gain.gain.value=CHIP_GAINS[type];src.connect(gain);gain.connect(chipBus);src.onended=()=>{src.disconnect();gain.disconnect()};src.start();
  }catch{}
}
function sfx(type){
  // The host sends recent audio cues independently of its local mute setting.
  if(network?.role==='host'&&Object.hasOwn(CHIP_EFFECTS,type)){soundEvents.push({id:++soundSerial,type,at:Date.now()});if(soundEvents.length>48)soundEvents.shift();}
  playSfx(type);
}
function tickAudio(){
  if(!audioCtx||!chipBus||!chipEngineGain)return;
  try{
    const time=audioCtx.currentTime,local=players[network?.role==='guest'?1:0];
    const active=soundOn&&state==='playing'&&!document.hidden&&local&&!local.dead&&!local.respawn;
    const moving=active&&local.move>0;
    chipBus.gain.setTargetAtTime(soundOn?.78:0,time,.018);
    chipEngineGain.gain.setTargetAtTime(active?(moving?.075:.032):0,time,.04);
    chipEngine.playbackRate.setTargetAtTime(moving?1.28+(local.speedLevel||0)*.12:.84,time,.055);
  }catch{}
}
function soundLabel(){$('sound').innerHTML=(soundOn?'♪':'♩')+' <span>Sound '+(soundOn?'on':'off')+'</span>'}soundLabel();
function showBanner(s,d=1.5){$('banner').textContent=s;$('banner').classList.remove('hidden');bannerTimer=d}
function formatClearTime(ms){const centis=Math.max(0,Math.floor(ms/10));return String(Math.floor(centis/6000)).padStart(2,'0')+':'+String(Math.floor(centis/100)%60).padStart(2,'0')+'.'+String(centis%100).padStart(2,'0')}
function updateHUD(force=false){if(!force&&clock-lastHud<.10)return;lastHud=clock;$('p2panel').classList.toggle('hidden',mode!==2&&!network);$('sector').textContent=String(stage).padStart(2,'0')+' / '+names[(stage-1)%names.length];$('biome').textContent=theme.name.toUpperCase();$('sectorTime').textContent=formatClearTime(state==='menu'?0:clearTime??Math.round(elapsed*1000));$('hostiles').textContent=String(state==='menu'?0:enemies.filter(e=>!e.dead).length+pending).padStart(2,'0');$('best').textContent=pad(best);const health=$('health'),segments=Math.min(8,base.max);if(health.children&&health.children.length!==segments){health.replaceChildren(...Array.from({length:segments},()=>document.createElement('i')))}health.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('off',i>=base.hp));for(let i=1;i<=2;i++){let p=players[i-1];$("p"+i+"lives").textContent=p?p.lives:'—';$("p"+i+"tier").textContent=p?tiers[p.tier-1]:'—';$("p"+i+"tier").dataset&&( $("p"+i+"tier").dataset.tier=p?.tier||0 );$("p"+i+"speed").textContent=p?String((p.speedLevel||0)+1)+'/4':'—';$("p"+i+"name").textContent=(typeof displayPilotName==='function'?displayPilotName(i):'')||'PLAYER 0'+i;$("p"+i+"score").textContent=pad(p?.score||0);$("p"+i+"state").textContent=state==='menu'?(i===1?'READY':'STANDBY'):!p?'STANDBY':p.dead?'ELIMINATED':p.respawn>0?'RESPAWN':p.shield>0?'SHIELDED':'ACTIVE'}$('mission').textContent=state==='menu'?'SELECT A GAME MODE':state==='paused'?'MISSION PAUSED':state==='over'?'MISSION FAILED':transition>0?'SECTOR SECURED':freeze>0?'EMP ACTIVE':fortify>0?'CORE FORTIFIED':base.hitCooldown>0?'CORE UNDER FIRE':'DEFEND THE COMMAND CORE';if(typeof syncRecordsToGame==='function')syncRecordsToGame()}
function score(p,n){if(!p)return;p.score+=n;let total=players.reduce((s,p)=>s+p.score,0);if(total>best){best=total;try{localStorage.setItem('iron-outpost-best',String(best))}catch{}}}
function solidCell(x,y){let v=grid[y]?.[x];return v===1||v===2||v===3}
function touchingCore(x,y,rad){return Math.abs(x-base.x)<28+rad&&Math.abs(y-base.y)<22+rad}
// Collision follows each tank's oriented hull, not the protruding cannon or its shadow.
// A small movement inset makes the 32px-wide corridors feel fair.
function bounds(t,dir=t?.dir??0){const wide=['heavy','breacher'].includes(t?.kind)?13.6:['scout','hunter'].includes(t?.kind)?10:11.5,long=['heavy','breacher'].includes(t?.kind)?14.6:['scout','hunter'].includes(t?.kind)?12.5:13;return dir%2?{rx:long,ry:wide}:{rx:wide,ry:long}}
function hitTank(x,y,t,r=1.5){let {rx,ry}=bounds(t),corner=2;rx+=.5;ry+=.5;let qx=Math.abs(x-t.x)-(rx-corner),qy=Math.abs(y-t.y)-(ry-corner);let d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-corner;return d<=r}
function moveRadius(t){return Math.max(bounds(t).rx,bounds(t).ry)}
function roundedOverlap(dx,dy,halfX,halfY,corner){
  dx=Math.abs(dx);dy=Math.abs(dy);
  if(dx>=halfX||dy>=halfY)return false;
  return !corner||Math.hypot(Math.max(0,dx-halfX+corner),Math.max(0,dy-halfY+corner))<corner;
}
function terrainFits(x,y,r,corner=0){
  if(x-r<1||y-r<1||x+r>W-1||y+r>H-1||roundedOverlap(x-base.x,y-base.y,28+r,23+r,corner))return false;
  for(let j=Math.floor((y-r)/T);j<=Math.floor((y+r-.001)/T);j++)for(let i=Math.floor((x-r)/T);i<=Math.floor((x+r-.001)/T);i++)if(solidCell(i,j)&&roundedOverlap(x-(i+.5)*T,y-(j+.5)*T,r+T/2,r+T/2,corner))return false;
  return true;
}
function passable(x,y,who,rad,heading=who?.dir??0){
  const r=rad??moveRadius(who),corner=rad!=null||who?.team!=='player'?0:4;
  if(!terrainFits(x,y,r,corner))return false;
  for(let o of [...players,...enemies]){if(o===who||o.dead||o.respawn)continue;const sum=r+moveRadius(o);if(roundedOverlap(o.x-x,o.y-y,sum,sum,4))return false}
  return true;
}
function onIce(p){return grid[Math.floor(p.y/T)]?.[Math.floor(p.x/T)]===5}
function playerSpeed(p){return 104+16*clamp(p.speedLevel||0,0,3)}
// Move first in the requested direction, use small corner assistance only if obstructed.
// Unlike forced grid snapping, open-field turns never drift sideways.
function moveTank(p,dir,speed,dt){
  const old=p.dir,[dx,dy]=dirs[dir],n=speed*dt*(onIce(p)?1.13:1);
  const fits=(x,y)=>passable(x,y,p);
  p.dir=dir;
  if(old!==dir)p.align=null;
  let travel=0;
  function sweep(vx,vy,amount){
    let moved=0;
    while(amount>.001){
      const step=Math.min(amount,1),x=p.x+vx*step,y=p.y+vy*step;
      if(!fits(x,y)){let lo=0,hi=step;for(let i=0;i<8;i++){let mid=(lo+hi)/2;if(fits(p.x+vx*mid,p.y+vy*mid))lo=mid;else hi=mid}p.x+=vx*lo;p.y+=vy*lo;moved+=lo;break}
      p.x=x;p.y=y;amount-=step;moved+=step;
    }
    return moved;
  }
  // If the previous turn established a safe lane, finish it only while needed.
  travel+=sweep(dx,dy,n);
  let left=n-travel;
  if(left>.02&&p.team==='player'){
    const cross=dx?'y':'x',nearest=Math.round(p[cross]/T)*T;
    const offsets=[nearest-p[cross],-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,-8,8].filter(v=>Math.abs(v)>.001&&Math.abs(v)<=8).sort((a,b)=>Math.abs(a)-Math.abs(b));
    let chosen=0;
    for(const offset of offsets){
      let ax=p.x+(dx?0:offset),ay=p.y+(dx?offset:0);
      if(!fits(ax,ay)||!fits(ax+dx*3,ay+dy*3))continue;
      let clear=true;for(let j=1;j<=Math.ceil(Math.abs(offset));j++){let step=Math.sign(offset)*Math.min(j,Math.abs(offset));if(!fits(p.x+(dx?0:step),p.y+(dx?step:0))){clear=false;break}}
      if(clear){chosen=offset;break}
    }
    if(chosen){let shifted=sweep(dx?0:Math.sign(chosen),dx?Math.sign(chosen):0,Math.min(left,Math.abs(chosen)));travel+=shifted;left-=shifted;if(left>.001)travel+=sweep(dx,dy,left)}
  }
  p.move=travel>.01?1:0;p.walk+=travel;p.slide=p.move&&onIce(p)?.28:0;return !!p.move;
}
function shoot(p){if(p.cd>0||p.dead||p.respawn>0||p.team==='enemy'&&(p.spawn>0||p.aimDir!=null||p.fireHold>0))return;let a=dirs[p.dir],tier=p.tier||1,enemy=p.team==='enemy';let n=enemy?Math.min(295,216+stage*10):(360+40*(tier-1));shots.push({netId:++entitySerial,x:p.x+a[0]*(Math.max(bounds(p).rx,bounds(p).ry)-1),y:p.y+a[1]*(Math.max(bounds(p).rx,bounds(p).ry)-1),vx:a[0]*n,vy:a[1]*n,owner:p,team:p.team,tier,life:2.7});p.cd=enemy?(p.kind==='gunner'?.88:p.kind==='raider'?1.16:p.kind==='hunter'?1.32:p.kind==='breacher'?1.88:1.65+rand()*.55)*enemyFireScale(stage):[.34,.285,.23,.19][tier-1];p.recoil=enemy?.13:.09;if(enemy){p.fireDir=p.dir;p.fireHold=.24;p.move=0}sfx(enemy?'enemyShoot':'shoot')}
function spawnEnemy(){if(pending<=0)return;let positions=Array.from({length:Math.floor((W-64)/T)+1},(_,i)=>32+i*T);for(let i=positions.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]]}let x=positions.find(x=>passable(x,32,null,15));if(x===undefined)return;const q=rand();let kind;if(stage===1){kind=spawnedCount===0?'basic':spawnedCount===2?'hunter':spawnedCount===4?'gunner':spawnedCount===8?'heavy':q<.36?'scout':q<.68?'basic':q<.88?'raider':'hunter'}else if(stage===2){kind=spawnedCount===2?'gunner':spawnedCount===5?'hunter':spawnedCount===8?'heavy':q<.24?'scout':q<.49?'basic':q<.70?'raider':q<.85?'heavy':'hunter'}else{kind=pending%7===0?'hunter':pending%8===0?'breacher':pending%6===0?'gunner':q<.20?'scout':q<.39?'basic':q<.57?'raider':q<.70?'heavy':q<.82?'gunner':q<.94?'hunter':'breacher'}const hp=kind==='heavy'?(stage<4?2:stage<9?3:4):kind==='breacher'?(stage<7?2:3):1;enemies.push({netId:++entitySerial,x,y:32,dir:2,team:'enemy',kind,hp,max:hp,tier:kind==='breacher'?4:kind==='heavy'&&stage>3?2:1,cd:1.0,nextPlayerDecision:elapsed+.45+Math.random()*.9,navPath:[],navBlocked:0,drop:isSupplyCarrier(spawnedCount,mode),dead:false,move:0,walk:0,spawn:1.0});pending--;spawnedCount++;}
function burst(x,y,color,n=14,power=90){for(let i=0;i<n;i++){let angle=rand()*Math.PI*2,s=rand()*power+12;particles.push({x,y,vx:Math.cos(angle)*s,vy:Math.sin(angle)*s,life:.25+rand()*.65,max:.9,color,size:1.5+rand()*4})}}
function explosion(x,y,large=false){burst(x,y,'#ffc365',large?31:16,large?150:100);burst(x,y,'#e96939',large?23:9);burst(x,y,'#6b7162',large?24:12,60);particles.push({x,y,life:.32,max:.32,r:large?28:13,ring:true,color:'#ffd28d'});shake=Math.max(shake,large?5:2);sfx(large?'boom':'coreBoom')}
function killEnemy(e,owner,allowDrop=true){if(e.dead)return;e.dead=true;score(owner,({heavy:350,scout:150,breacher:450,gunner:300,hunter:250})[e.kind]||200);explosion(e.x,e.y,true);if(e.drop&&allowDrop){let type;if(upgradeDrops<(mode===2?2:1)&&players.some(p=>p.tier<4)){type='upgrade';upgradeDrops++}else if(speedDrops<(mode===2?2:1)&&players.some(p=>(p.speedLevel||0)<3)){type='speed';speedDrops++}else{const q=rand();type=q<.24?'upgrade':q<.40?'speed':q<.60?'shield':q<.70?'life':q<.86?'fortify':q<.97?'freeze':'blast';if(type==='speed'&&players.every(p=>p.dead||(p.speedLevel||0)>=3)||type==='upgrade'&&players.every(p=>p.dead||p.tier>=4))type='shield'}items.push({x:e.x,y:e.y,type,life:18});sfx('supply')}}
function damagePlayer(p){if(p.shield>0){burst(p.x,p.y,'#90dfff',9);sfx('shield');return}p.lives--;p.tier=Math.max(1,p.tier-1);p.speedLevel=Math.max(0,(p.speedLevel||0)-1);explosion(p.x,p.y,true);if(p.lives<=0)p.dead=true;else p.respawn=1.8;if(players.every(p=>p.dead))endGame('ALL TANKS LOST')}
function collect(p,item){item.life=0;p.lastPickup=++entitySerial;score(p,75);sfx('pickup');burst(p.x,p.y,colors[item.type],18);showBanner(({upgrade:'WEAPON UPGRADED',speed:'MOBILITY UPGRADED',shield:'ENERGY SHIELD',blast:'FIELD STRIKE',freeze:'EMP FIELD ACTIVE',life:'REINFORCEMENT RECEIVED',fortify:'CORE DEFENSE REPAIRED'})[item.type],1.3);switch(item.type){case'upgrade':p.tier=Math.min(4,p.tier+1);p.upgradeFx=1.35;p.shield=Math.max(p.shield,BALANCE.upgradeShield);break;case'speed':p.speedLevel=Math.min(3,(p.speedLevel||0)+1);p.upgradeFx=1.35;break;case'shield':p.shield=BALANCE.shieldTime;break;case'blast':enemies.forEach(e=>killEnemy(e,p,false));break;case'freeze':freeze=BALANCE.freezeTime;break;case'life':p.lives=Math.min(5,p.lives+1);break;case'fortify':base.hp=Math.min(base.max,base.hp+BALANCE.fortifyRepair);fortify=BALANCE.fortifyTime;buildPerimeter(true);break}}
// A hit cuts a consistent two-tile section centered on the nearest grid seam.
// Only the first impacted row/column is damaged; an empty neighboring tile stays empty.
function breakWallPair(b,x,y){
  const vertical=Math.abs(b.vy)>Math.abs(b.vx),cross=vertical?b.x:b.y;
  const seam=Math.round(cross/T);
  let count=0;
  for(let k of [seam-1,seam]){
    let i=vertical?k:x,j=vertical?y:k,v=grid[j]?.[i];
    if(v!==1&&!(v===2&&b.tier>=4))continue;
    grid[j][i]=0;count++;burst(i*T+8,j*T+8,v===1?theme.brick[2]:theme.steel[2],8,65);
  }
  return count;
}
function wallImpact(b,radius){
  const vertical=Math.abs(b.vy)>Math.abs(b.vx),forward=(vertical?b.vy:b.vx)>0;
  const along=vertical?b.y:b.x,cross=vertical?b.x:b.y;
  let first=Math.floor((along-radius)/T),last=Math.floor((along+radius)/T);
  // Examine the surface nearest the incoming shell first, never a layer behind it.
  for(let row=forward?first:last;forward?row<=last:row>=first;row+=forward?1:-1){
    let touches=false,breakable=false;
    for(let col=Math.floor((cross-radius)/T);col<=Math.floor((cross+radius)/T);col++){
      let i=vertical?col:row,j=vertical?row:col,v=grid[j]?.[i];
      if(v===1||v===2)touches=true;if(v===1||v===2&&b.tier>=4)breakable=true;
    }
    if(touches)return vertical?{x:Math.floor(cross/T),y:row,breakable}:{x:row,y:Math.floor(cross/T),breakable};
  }
  return null;
}
function updateBullet(b,dt){let steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/2));for(let k=0;k<steps;k++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;if(b.x<0||b.x>=W||b.y<0||b.y>=H){b.life=0;return}let radius=b.tier===4?2:1.5;const impact=wallImpact(b,radius);if(impact){const broken=impact.breakable&&breakWallPair(b,impact.x,impact.y);if(!broken)burst(b.x,b.y,'#dbe2d2',6,35);sfx(broken?'brick':'steel');b.life=0;return}if(touchingCore(b.x,b.y,radius)){if(b.team==='enemy'&&fortify<=0&&!(base.hitCooldown>0)){base.hp--;base.hitCooldown=BALANCE.coreDamageCooldown;explosion(base.x,base.y);flash=.15;if(base.hp<=0){base.hp=0;explosion(base.x,base.y,true);endGame('COMMAND CORE DESTROYED')}}else{burst(b.x,b.y,'#b3d298',8);sfx('steel')}b.life=0;return}for(let other of shots){if(other===b||other.life<=0||other.team===b.team)continue;if(Math.hypot(b.x-other.x,b.y-other.y)<=4){b.life=0;other.life=0;burst(b.x,b.y,'#fff1c1',5,45);sfx('deflect');return}}let targets=b.team==='player'?enemies:players;for(let p of targets){if(p.dead||p.respawn||p.spawn>0)continue;if(hitTank(b.x,b.y,p,b.tier===4?2:1.5)){b.life=0;if(p.team==='player')damagePlayer(p);else{p.hp-=b.tier>=4?2:1;if(p.hp<=0)killEnemy(p,b.owner);else{burst(b.x,b.y,'#ffb96a',9);sfx('hit')}}return}}}}
// Tile-boundary A* routes fit the actual tank hull, not just its center point.
// Brick is expensive but traversable after firing; steel and water are impassable.
const NAV_COLS=C+1,NAV_ROWS=R+1,NAV_COUNT=NAV_COLS*NAV_ROWS;
const navId=(x,y)=>Math.round(y/T)*NAV_COLS+Math.round(x/T);
const navX=id=>(id%NAV_COLS)*T,navY=id=>Math.floor(id/NAV_COLS)*T;
function terrainFor(x,y,r,breachSteel=false){
  if(x-r<1||y-r<1||x+r>W-1||y+r>H-1||(Math.abs(x-base.x)<28+r&&Math.abs(y-base.y)<23+r))return -1;
  let bricks=0;
  for(let j=Math.floor((y-r)/T);j<=Math.floor((y+r-.01)/T);j++)for(let i=Math.floor((x-r)/T);i<=Math.floor((x+r-.01)/T);i++){
    const v=grid[j]?.[i];if(v===3||v===2&&!breachSteel)return -1;if(v===1)bricks++;if(v===2&&breachSteel)bricks+=3;
  }return bricks;
}
function attackDir(x,y,target,limit=22){let dx=target.x-x,dy=target.y-y;
  if(Math.abs(dx)<=limit&&Math.abs(dy)>18)return dy>0?2:0;
  if(Math.abs(dy)<=limit&&Math.abs(dx)>18)return dx>0?1:3;return -1;
}
function rayClear(x,y,dir,range,allowBrick=false,allowSteel=false){let [dx,dy]=dirs[dir];
  for(let i=17;i<range;i+=8){let xx=x+dx*i,yy=y+dy*i;for(let j=Math.floor((yy-1.6)/T);j<=Math.floor((yy+1.6)/T);j++)for(let k=Math.floor((xx-1.6)/T);k<=Math.floor((xx+1.6)/T);k++){let v=grid[j]?.[k];if((v===2&&!allowSteel)||(!allowBrick&&v===1))return false;}}return true;
}
function canAttackCore(e){let d=attackDir(e.x,e.y,base,24);if(d%2===1&&Math.abs(e.y-base.y)>19)return -1;return d!==-1&&dist(e,base)<=105&&rayClear(e.x,e.y,d,Math.abs((d%2?base.x-e.x:base.y-e.y))-24,true,e.kind==='breacher')?d:-1;}
// Each tank keeps its own random route profile so paths vary across runs without
// changing randomly every simulation tick. Breach-oriented tanks prefer shorter
// routes through masonry, while flankers look for alternate approaches.
function initEnemyRoute(e){if(e.navSeed==null)e.navSeed=(Math.random()*0xffffffff)>>>0;if(e.navStyle==null)e.navStyle=e.kind==='breacher'||(e.kind==='raider'&&Math.random()<.8)||Math.random()<.52?'breach':'flank';if(e.navSide==null)e.navSide=e.navStyle==='breach'&&Math.random()<.65?0:Math.floor(Math.random()*3);if(e.navWanderAt==null)e.navWanderAt=elapsed+5+Math.random()*9;if(e.navWanderEligible==null)e.navWanderEligible=Math.random()<Math.max(.16,.29-(stage-1)*.015);}
function routeNoise(id,seed){let n=Math.imul(id^seed,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
function pathToCore(e,start){initEnemyRoute(e);
  const r=Math.max(bounds(e).rx,bounds(e).ry);const goalIds=[];
  // Attack the front or either flank. Split preferences across the enemy wave.
  const frontY=H-64, flankY=H-32;
  for(const [x,y,side] of [[400,frontY,0],[416,frontY,0],[432,frontY,0],[336,flankY,1],[336,H-16,1],[496,flankY,2],[496,H-16,2]]){
    let d=attackDir(x,y,base,24);if(terrainFor(x,y,r,e.kind==='breacher')>=0&&d>=0&&rayClear(x,y,d,Math.abs(d%2?base.x-x:base.y-y)-24,true,e.kind==='breacher'))goalIds.push({id:navId(x,y),x,y,penalty:side===e.navSide?0:7});
  }
  if(!goalIds.length){for(const [x,y] of [[400,H-112],[416,H-112],[432,H-112],[336,H-48],[496,H-48]])if(terrainFor(x,y,r,e.kind==='breacher')>=0)goalIds.push({id:navId(x,y),x,y,penalty:0});}
  if(!goalIds.length)return [];
  const dest=new Set(goalIds.map(g=>g.id)),goalPenalty=new Map(goalIds.map(g=>[g.id,g.penalty])), gScore=new Float32Array(NAV_COUNT).fill(Infinity),parent=new Int32Array(NAV_COUNT).fill(-1),closed=new Uint8Array(NAV_COUNT),heap=[];
  const h=(x,y)=>Math.min(...goalIds.map(g=>Math.abs(g.x-x)/T+Math.abs(g.y-y)/T+g.penalty));
  function push(id,f){let i=heap.length;heap.push([id,f]);while(i>0){let a=(i-1)>>1;if(heap[a][1]<=f)break;heap[i]=heap[a];i=a}heap[i]=[id,f];}
  function pop(){let first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1][1]<heap[c][1])c++;if(heap[c][1]>=last[1])break;heap[i]=heap[c];i=c;}heap[i]=last;}return first[0];}
  const traffic=[...enemies,...players].filter(t=>t!==e&&!t.dead&&!t.respawn);
  gScore[start]=0;push(start,h(navX(start),navY(start)));let nearest=start,nearH=h(navX(start),navY(start));
  while(heap.length){let id=pop();if(closed[id])continue;closed[id]=1;let x=navX(id),y=navY(id),remaining=h(x,y);if(remaining<nearH){nearH=remaining;nearest=id;}if(dest.has(id)){nearest=id;break;}
    for(const [dx,dy] of dirs){const nx=x+dx*T,ny=y+dy*T;if(nx<0||nx>W||ny<0||ny>H)continue;const nid=navId(nx,ny);if(closed[nid])continue;const bricks=terrainFor(nx,ny,r,e.kind==='breacher');if(bricks<0)continue;let congestion=0;
      for(let t of traffic){let ax=Math.abs(t.x-nx),ay=Math.abs(t.y-ny);if(ax<r+Math.max(bounds(t).rx,bounds(t).ry)+3&&ay<r+Math.max(bounds(t).rx,bounds(t).ry)+3)congestion+=t.team==='enemy'?7:9;}
      let brickCost=e.navStyle==='breach'?(e.kind==='breacher'?1.5:2.1):4.5;let cost=gScore[id]+1+bricks*brickCost+routeNoise(nid,e.navSeed)*1.15+congestion+(goalPenalty.get(nid)||0)+(e.navAvoid===nid&&elapsed<(e.navAvoidUntil||0)?35:0);if(cost>=gScore[nid])continue;gScore[nid]=cost;parent[nid]=id;push(nid,cost+h(nx,ny));
    }
  }
  if(nearest===start)return [];const path=[];for(let p=nearest;p!==start&&p!==-1;p=parent[p])path.push(p);return path.reverse();
}
function wanderPath(e,here){const r=Math.max(bounds(e).rx,bounds(e).ry),visited=new Set([here]),path=[];let x=navX(here),y=navY(here);const limit=4+Math.floor(Math.random()*3);
 for(let i=0;i<limit;i++){let choices=[];for(let d=0;d<4;d++){let [dx,dy]=dirs[d],nx=x+dx*T,ny=y+dy*T,id=navId(nx,ny);if(visited.has(id)||terrainFor(nx,ny,r,false)!==0||!passable(nx,ny,e,r)||Math.hypot(nx-base.x,ny-base.y)<145)continue;choices.push({id,x:nx,y:ny,score:Math.random()+(d===0?.35:d%2?.25:-.3)})}if(!choices.length)break;choices.sort((a,b)=>b.score-a.score);let next=choices[0];visited.add(next.id);path.push(next.id);x=next.x;y=next.y;}
 return path.length>=2?path:[];
}
// Body and cannon always turn together. An enemy cannot rotate or drive away
// until its shot is visibly out of the muzzle.
function queueEnemyAim(e,dir,target=null){
  if(e.cd>0||e.fireHold>0||e.aimDir!=null||dir<0||dir>3)return false;
  e.dir=dir;e.move=0;e.aimDir=dir;e.aimTime=target?.id!=null ? .17+Math.random()*.19 : .13;e.aimPlayerId=target?.id??null;
  return true;
}
function faceAndFire(e,dir){
  if(e.fireHold>0||e.aimDir!=null)return;
  if(e.dir!==dir&&e.cd<=0){queueEnemyAim(e,dir);return}
  e.dir=dir;if(e.cd<=0)shoot(e);
}
function serviceEnemyFire(e,dt){
  if(e.fireHold>0){e.dir=e.fireDir;e.move=0;e.fireHold=Math.max(0,e.fireHold-dt);return true;}
  if(e.aimDir==null)return false;
  e.dir=e.aimDir;e.move=0;e.aimTime-=dt;
  if(e.aimTime>0)return true;
  const targetId=e.aimPlayerId,aim=e.aimDir;e.aimDir=null;e.aimPlayerId=null;e.aimTime=0;
  if(targetId!=null){
    const target=players.find(p=>p.id===targetId&&!p.dead&&!p.respawn);
    // Do not track a moving player by swinging the barrel on the firing frame.
    if(!target||attackDir(e.x,e.y,target,11)!==aim||!rayClear(e.x,e.y,aim,dist(e,target)-12))return true;
  }
  shoot(e);return true;
}
function enemyTarget(e,dir){
  let nearest=null,bestDist=Infinity;
  for(const p of players){
    if(p.dead||p.respawn)continue;
    const distance=dist(p,e),aim=attackDir(e.x,e.y,p,11),special=e.kind==='hunter'||e.kind==='gunner';
    if(aim<0||distance>(special?270:220)||(aim!==dir&&!special&&distance>170)||!rayClear(e.x,e.y,aim,distance-12))continue;
    const priority=distance+(p.shield>0?65:0)+Math.random()*45;
    if(priority<bestDist){bestDist=priority;nearest={p,aim,distance}}
  }
  return nearest;
}
// Player targeting has a per-tank decision clock, randomized hesitation and willingness.
function maybePlayerShot(e,dir){
  if(e.cd>0||e.fireHold>0||e.aimDir!=null)return false;
  if(elapsed<(e.nextPlayerDecision??0))return false;
  e.nextPlayerDecision=elapsed+.38+Math.random()*.88;
  const target=enemyTarget(e,dir);
  if(!target)return false;
  const specialist=e.kind==='hunter'||e.kind==='gunner';
  const chance=Math.min(.86,(specialist?.66:.43)+(target.distance<95?.18:0)+(target.aim===dir?.10:0));
  if(Math.random()>=chance)return false;
  return queueEnemyAim(e,target.aim,target.p);
}
function enemyAI(e,dt){
  if(e.dead)return;if(e.spawn>0){e.spawn-=dt;return;}
  e.cd=Math.max(0,e.cd-dt);e.recoil=Math.max(0,(e.recoil||0)-dt);if(freeze>0){e.move=0;return;}
  if(serviceEnemyFire(e,dt))return;
  e.navBlocked??=0;e.navPath??=[];initEnemyRoute(e);let speed=(({scout:103,heavy:48,raider:76,hunter:91,gunner:62,breacher:56})[e.kind]||63)+Math.min(stage,14)*2;speed*=enemyPace(stage);
  // Plan only at intersections; retain course through a corridor instead of oscillating.
  const atNode=Math.abs(e.x-Math.round(e.x/T)*T)<.01&&Math.abs(e.y-Math.round(e.y/T)*T)<.01;
  if(atNode){let here=navId(e.x,e.y);e.navFrom=here;
    if(e.navPath[0]===here)e.navPath.shift();
    if(e.navWanderUntil&&(elapsed>=e.navWanderUntil||!e.navPath.length)){e.navWanderUntil=0;e.navPath=[];e.navReplan=0;}
    if(e.navWanderEligible&&!e.navWanderUsed&&elapsed>=e.navWanderAt&&dist(e,base)>170){let detour=wanderPath(e,here);e.navWanderUsed=true;if(detour.length){e.navPath=detour;e.navWanderUntil=elapsed+2.15;e.navSeed=(Math.random()*0xffffffff)>>>0;e.navSide=(e.navSide+1+Math.floor(Math.random()*2))%3;}}
    let attack=canAttackCore(e);
    if(attack>=0){e.navPath=[];e.move=0;e.navBlocked=0;if(!maybePlayerShot(e,e.dir))faceAndFire(e,attack);return;}
    if(!e.navWanderUntil&&(!e.navPath.length||elapsed>(e.navReplan||0))){
      e.navPath=pathToCore(e,here);e.navReplan=elapsed+1.9+(e.navSeed%7)*.15;
      if(!e.navPath.length){e.move=0;let d=attackDir(e.x,e.y,base,24);if(d>=0)faceAndFire(e,d);return;}
    }
  }
  if(!e.navPath.length){ // Recover imported/off-grid entities by returning to the nearest intersection.
    e.navPath=[navId(e.x,e.y)];
  }
  let next=e.navPath[0],tx=navX(next),ty=navY(next),dx=tx-e.x,dy=ty-e.y;
  let dir=Math.abs(dx)>.01?(dx>0?1:3):(dy>0?2:0),remaining=Math.abs(dir%2?dx:dy),step=Math.min(remaining,speed*dt*(onIce(e)?1.13:1));
  const [vx,vy]=dirs[dir],nx=e.x+vx*step,ny=e.y+vy*step,r=Math.max(bounds(e).rx,bounds(e).ry);
  e.dir=dir;
  if(step>.001&&passable(nx,ny,e,r)){
    e.x=nx;e.y=ny;e.move=1;e.walk+=step;e.navBlocked=0;
    if(Math.abs(e.x-tx)<.02&&Math.abs(e.y-ty)<.02){e.x=tx;e.y=ty;e.navFrom=next;e.navPath.shift();}
    // Shoot visible players without abandoning the route to the command core.
    if(e.cd<=0){if(maybePlayerShot(e,dir))return;if(!e.navWanderUntil){const nextBlocks=e.navPath.slice(0,3).some(id=>{let xx=navX(id),yy=navY(id),dd=attackDir(e.x,e.y,{x:xx,y:yy},3);return dd===dir&&Math.hypot(xx-e.x,yy-e.y)<=70&&terrainFor(xx,yy,r,e.kind==='breacher')>0});if(nextBlocks){shoot(e);return}}let coreDir=attackDir(e.x,e.y,base,20);if(coreDir===dir&&dist(e,base)<Math.min(400,200+stage*25)&&rayClear(e.x,e.y,dir,dist(e,base)-24,true,e.kind==='breacher'))shoot(e);}
    return;
  }
  e.move=0;if(maybePlayerShot(e,dir))return;const blockage=terrainFor(nx,ny,r,e.kind==='breacher');
  if(blockage>0){ // Hold aim and clear destructible walls instead of giving up the route.
    e.navBlocked=0;e.navReplan=elapsed+2.2;e.navWanderUntil=0;faceAndFire(e,dir);return;
  }
  e.navBlocked+=dt;
  if(e.navBlocked>.65){ // A tank, newly reinforced wall, or other blockage: back out and pick another route.
    e.navAvoid=next;e.navAvoidUntil=elapsed+3.5;e.navReplan=0;e.navBlocked=0;e.navWanderUntil=0;
    let previous=e.navFrom;if(atNode){e.navPath=[];}else if(previous!=null&&previous!==next){e.navPath=[previous];}else{e.navPath=[];}
  }
}
function readControlInput(){let gp=gamepads[0],dir=-1;for(let key of keys){let d=keyDirections[key];if(d!==undefined)dir=d}if(gp){let x=gp.axes[0]||0,y=gp.axes[1]||0;if(Math.abs(x)>.3||Math.abs(y)>.3)dir=Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0);[12,15,13,14].forEach((b,k)=>{if(gp.buttons[b]?.pressed)dir=k})}return {dir,fire:keys.has(' ')||!!gp?.buttons[0]?.pressed||!!gp?.buttons[7]?.pressed}}
function inputs(p,i,dt){let input=i===1?(network?.role==='host'&&Date.now()-network.inputAt<750?network.input:null):readControlInput();let d=input?.dir??-1;if(d>=0&&d<=3)moveTank(p,d,playerSpeed(p),dt);else if(p.slide>0&&onIce(p)){let left=p.slide-dt;moveTank(p,p.dir,80,dt);p.slide=left}else{p.move=0;p.align=null}if(input?.fire)shoot(p)}
function update(dt){clock+=dt;if(bannerTimer>0){bannerTimer-=dt;if(bannerTimer<=0)$('banner').classList.add('hidden')}if(state!=='playing')return;elapsed+=dt;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-dt);freeze=Math.max(0,freeze-dt);if(fortify>0){fortify=Math.max(0,fortify-dt);if(fortify===0)expireFortification()}flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt*18);
for(let i=0;i<players.length;i++){let p=players[i];if(p.dead)continue;if(p.respawn>0){p.respawn-=dt;if(p.respawn<=0){let sx=p.id===1?310:522,spot;for(let y of [H-34,H-50,H-18])for(let x of [sx,sx-16,sx+16,sx-32,sx+32])if(!spot&&passable(x,y,p,undefined,0))spot={x,y};if(spot){p.respawn=0;p.x=spot.x;p.y=spot.y;p.dir=0;p.shield=BALANCE.respawnShield;showBanner('REINFORCEMENT DEPLOYED',1);sfx('respawn')}else p.respawn=.35}continue}p.shield=Math.max(0,p.shield-dt);p.upgradeFx=Math.max(0,(p.upgradeFx||0)-dt);p.cd=Math.max(0,p.cd-dt);p.recoil=Math.max(0,(p.recoil||0)-dt);inputs(p,i,dt);for(let item of items)if(item.life>0&&dist(item,p)<25)collect(p,item)}
if(transition>0){transition-=dt;if(transition<=0){setStage(stage+1,true);return}}else{spawnTimer-=dt;if(spawnTimer<=0&&pending>0&&enemies.length<activeEnemyLimit(stage,mode)){spawnEnemy();spawnTimer=spawnDelay(stage)}for(let e of enemies)enemyAI(e,dt);for(let b of shots){b.life-=dt;if(b.life>0)updateBullet(b,dt);if(state==='over')break}enemies=enemies.filter(e=>!e.dead);shots=shots.filter(b=>b.life>0);if(state==='playing'&&pending===0&&enemies.length===0){players.forEach(p=>{if(!p.dead){score(p,500);if(stage%3===0)p.lives=Math.min(p.lives+1,Math.max(4,p.lives));}});clearTime=Math.round(elapsed*1000);transition=2.8;shots=[];showBanner('SECTOR SECURED · '+formatClearTime(clearTime)+' · +500',2.7);sfx('clear');if(typeof submitClear==='function')submitClear(stage,clearTime,players.reduce((sum,p)=>sum+p.score,0))}}
for(let i of items)i.life-=dt;items=items.filter(i=>i.life>0);for(let p of particles){p.life-=dt;if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.1,dt);p.vy*=Math.pow(.1,dt)}}particles=particles.filter(p=>p.life>0);updateHUD();}
// A hand-drawn, original industrial battlefield. Rendering uses canvas geometry only.
const floor=document.createElement('canvas');floor.width=W;floor.height=H;const fc=floor.getContext('2d');
function buildFloor(){
 const grad=fc.createLinearGradient(0,0,W,H);grad.addColorStop(0,theme.floor[0]);grad.addColorStop(1,theme.floor[1]);fc.fillStyle=grad;fc.fillRect(0,0,W,H);
 let r=70121+themeIndex*30197;const rr=()=>{r=(Math.imul(r,1664525)+1013904223)|0;return(r>>>0)/4294967296};
 for(let y=0;y<H;y+=32)for(let x=0;x<W;x+=32){fc.fillStyle=theme.noise[rr()<.5?0:1];fc.fillRect(x+1,y+1,30,30);fc.strokeStyle=theme.grid;fc.strokeRect(x+.5,y+.5,32,32)}
 // Small material-specific floor details, baked into the background once per sector.
 for(let i=0;i<3200;i++){let x=rr()*W,y=rr()*H;fc.fillStyle=theme.noise[rr()>.6?0:1];fc.fillRect(x,y,1+rr()*4,1+rr()*2)}
 if(theme.kind==='snow'){
   for(let i=0;i<280;i++){let x=rr()*W,y=rr()*H;fc.fillStyle=rr()<.5?'#ffffff36':'#5f8ba733';fc.beginPath();fc.ellipse(x,y,5+rr()*19,2+rr()*7,-.2,0,Math.PI*2);fc.fill()}
 }else if(theme.kind==='desert'){
   fc.strokeStyle='#e6b87442';fc.lineWidth=1.5;for(let i=0;i<210;i++){let x=rr()*W,y=rr()*H;fc.beginPath();fc.moveTo(x,y);fc.quadraticCurveTo(x+10,y-3,x+18+rr()*20,y+1);fc.stroke()}
 }else if(theme.kind==='city'){
   fc.fillStyle='#111b2b70';for(let x of [6,16,30,46])fc.fillRect(x*T,0,2*T,H);for(let y of [10,19,28])fc.fillRect(0,y*T,W,2*T);fc.strokeStyle='#c2b97c68';fc.lineWidth=1;fc.setLineDash([12,10]);for(let x of [7,17,31,47]){fc.beginPath();fc.moveTo(x*T,0);fc.lineTo(x*T,H);fc.stroke()}for(let y of [11,20,29]){fc.beginPath();fc.moveTo(0,y*T);fc.lineTo(W,y*T);fc.stroke()}fc.setLineDash([])
 }else if(theme.kind==='quarry'){
   fc.strokeStyle='#e18b5548';fc.lineWidth=1;for(let i=0;i<160;i++){let x=rr()*W,y=rr()*H;fc.beginPath();fc.moveTo(x,y);fc.lineTo(x+3,y+8);fc.lineTo(x-3,y+15);fc.lineTo(x+9,y+22);fc.stroke()}
 }else if(theme.kind==='forest'){
   for(let i=0;i<260;i++){let x=rr()*W,y=rr()*H;fc.fillStyle=rr()<.5?'#92ac5c27':'#142b2166';fc.beginPath();fc.arc(x,y,3+rr()*11,0,Math.PI*2);fc.fill()}
 }
 fc.strokeStyle=theme.kind==='snow'?'#e1f3fc88':'#d6e5bb45';fc.lineWidth=2;fc.strokeRect(4,4,W-8,H-8);

}
buildFloor();
function cell(x,y,v){let a=x*T,b=y*T;
 if(v===1){const [dark,main,light,edge]=theme.brick;rect(a,b,16,16,dark);rect(a+1,b+1,14,6,main);rect(a+1,b+8,7,6,main);rect(a+9,b+8,6,6,light);rect(a+1,b+1,14,1,light);rect(a,b+15,16,1,edge);rect(a+3,b+6,10,1,edge);if(theme.kind==='snow')rect(a+1,b,14,2,'#eff9fb');if(theme.kind==='quarry'||theme.kind==='desert'){rect(a+3,b+3,2,2,dark);rect(a+11,b+9,3,1,edge)}}
 else if(v===2){const [dark,main,light,edge]=theme.steel;rect(a,b,16,16,dark);rect(a+1,b+1,14,14,edge);rect(a+2,b+2,12,10,main);rect(a+2,b+2,12,1,light);rect(a+3,b+12,10,2,edge);for(let i of [3,12])for(let j of [3,12])rect(a+i,b+j,1,1,light)}
 else if(v===5){const [dark,main,light]=theme.ice;rect(a,b,16,16,dark);rect(a+1,b+1,14,14,main);rect(a+2,b+3,11,2,light);ctx.strokeStyle=light+'99';ctx.beginPath();ctx.moveTo(a+3,b+15);ctx.lineTo(a+11,b+6);ctx.lineTo(a+15,b+5);ctx.stroke()}
 else if(v===3){const [dark,main,light]=theme.water;rect(a,b,16,16,dark);rect(a,b,16,1,main+'88');let d=(clock*13+x*3+y*2)%16;rect(a+d,b+4,Math.min(16-d,8),1,main);rect(a+(d+6)%16,b+11,Math.min(5,16-(d+6)%16),1,light+'88');if(theme.kind==='quarry'){rect(a,b+1,16,2,main);rect(a+(d+4)%16,b+7,Math.min(3,16-(d+4)%16),1,light)}}
}
function vegetation(x,y){let a=x*T,b=y*T;for(let i=0;i<4;i++){let xx=a+((x*13+y*7+i*9)%15),yy=b+((y*9+x*3+i*5)%15);ctx.fillStyle=theme.foliage[i]+'ee';ctx.beginPath();ctx.arc(xx,yy,7+(i%2),0,Math.PI*2);ctx.fill();ctx.fillStyle=theme.foliage[3]+'77';ctx.beginPath();ctx.arc(xx-2,yy-2,3,0,Math.PI*2);ctx.fill()}}
function drawCore(){let {x,y,hp}=base;ctx.save();ctx.translate(x,y);rect(-32,-22,69,53,'#0c100cb0');rect(-30,-25,60,48,'#303a32');rect(-26,-22,52,44,hp>0?'#697565':'#3e3530');rect(-24,-20,48,4,'#a0ae83');rect(-22,-15,44,31,'#1d2924');rect(-17,-11,34,22,hp>0?'#354e3c':'#482b24');for(let i=-1;i<=1;i++){rect(i*12-3,-8,6,16,hp>0?(hp<3?'#d58851':'#b8e4a0'):'#492722');rect(i*12-2,-7,4,14,hp>0?'#d7f0b5':'#312319')}rect(-28,-26,6,48,'#4e5e4d');rect(22,-26,6,48,'#4e5e4d');for(let i=0;i<3;i++){rect(-30,-19+i*17,8,7,'#919276');rect(22,-19+i*17,8,7,'#919276')}ctx.strokeStyle=hp>0?'#b9da81':'#a44f35';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,-27);ctx.lineTo(-12,-39);ctx.lineTo(1,-39);ctx.stroke();ctx.beginPath();ctx.arc(4,-39,8,-2.5,-.4);ctx.stroke();rect(5,20,3,2,'#d7d47c');if(base.hitCooldown>0&&hp>0){ctx.strokeStyle='#ff805caa';ctx.lineWidth=2;ctx.strokeRect(-32,-26,64,50)}if(fortify>0){ctx.strokeStyle='#e3b16cbb';ctx.lineWidth=2;ctx.strokeRect(-35,-30,70,60)}ctx.restore();}
function drawTank(p){if(p.dead||p.respawn>0)return;let enemy=p.team==='enemy',heavy=p.kind==='heavy'||p.kind==='breacher',light=p.kind==='scout'||p.kind==='hunter';ctx.save();if(enemy&&p.spawn>0)ctx.globalAlpha=.5+.5*(1-Math.min(1,p.spawn/1.1));ctx.translate(p.x+2,p.y+4);ctx.rotate(p.dir*Math.PI/2);rect(-14,-16,28,34,'#080d09a0');ctx.restore();ctx.save();if(enemy&&p.spawn>0)ctx.globalAlpha=.5+.5*(1-Math.min(1,p.spawn/1.1));ctx.translate(p.x,p.y);ctx.rotate(p.dir*Math.PI/2);let main=enemy?(({breacher:'#939eaf',gunner:'#9876bb',hunter:'#de9856',heavy:'#966b60',scout:'#b98864'})[p.kind]||'#b27058'):p.color,edge=enemy?'#442e35':p.id===2?'#37616c':'#75633d',lightCol=enemy?(({breacher:'#d2e4ed',gunner:'#d3acf0',hunter:'#ffe2a5'})[p.kind]||'#dab294'):p.id===2?'#b3e8ec':'#f6dda0';let w=heavy?15:light?11:13,lh=heavy?16:14;if(!enemy){if(p.tier===2)main=p.id===1?'#e4b54f':'#67c7dd';if(p.tier===3)main=p.id===1?'#dca03c':'#4aa3bf';if(p.tier===4){main=p.id===1?'#b57b32':'#367d9e';edge=p.id===1?'#61421f':'#294a61';lightCol=p.id===1?'#ffe0a2':'#a7f2ff'}}
rect(-w,-lh,7,lh*2,'#262c27');rect(w-7,-lh,7,lh*2,'#262c27');for(let i=-lh+1;i<lh;i+=5){let v=Math.floor(p.walk/3)%5;rect(-w+1,i+v%3,5,2,'#667063');rect(w-6,i+v%3,5,2,'#667063')}
rect(-w+4,-lh-1,w*2-8,lh*2+2,edge);rect(-w+5,-lh,w*2-10,lh*2,main);rect(-w+5,-lh,w*2-10,3,lightCol);rect(-w+6,lh-7,w*2-12,5,'#352f29');for(let j=0;j<3;j++)rect(-5+j*4,lh-6,2,3,'#151c18');
rect(-8,-8,16,16,edge);rect(-7,-9,14,14,main);rect(-7,-9,14,2,lightCol);rect(-4,-6,8,9,lightCol);rect(-3,-8,6,6,edge);let recoil=p.recoil>0?3:0;rect(-2,-22+recoil,4,18,edge);rect(-1,-23+recoil,2,17,lightCol);rect(-4,-24+recoil,8,4,main);rect(-w+1,-lh+1,3,3,'#ede3a6');rect(w-4,-lh+1,3,3,'#ede3a6');if(!enemy&&p.tier>=2){ // Vanguard: armor plates, wider turret, visible barrel sleeve.
 rect(-10,-11,5,20,edge);rect(5,-11,5,20,edge);rect(-9,-9,3,16,lightCol);rect(6,-9,3,16,lightCol);
 rect(-8,-9,16,15,main);rect(-7,-8,14,2,lightCol);rect(-5,-5,10,9,edge);rect(-4,-4,8,7,main);rect(-3,-24+recoil,6,17,edge);rect(-2,-24+recoil,4,12,lightCol);rect(-4,-25+recoil,8,4,main);
}if(!enemy&&p.tier>=3){ // Enforcer: angular armor, reinforced tracks, raised cannon assembly.
 rect(-12,-12,4,23,main);rect(8,-12,4,23,main);for(let y=-10;y<10;y+=6){rect(-12,y,3,2,lightCol);rect(9,y,3,2,lightCol)}
 rect(-9,-10,18,3,lightCol);rect(-9,-7,18,13,edge);rect(-7,-7,14,12,main);rect(-5,-5,10,7,lightCol);rect(-4,-25+recoil,8,15,edge);rect(-3,-25+recoil,6,12,main);rect(-5,-27+recoil,10,5,lightCol);rect(-6,8,12,4,edge);rect(-4,9,8,2,lightCol);
}if(!enemy&&p.tier===4){ // Juggernaut: bright armored blocks, large siege cannon and exhaust grilles.
 rect(-12,-13,5,25,edge);rect(7,-13,5,25,edge);rect(-11,-11,3,8,lightCol);rect(8,-11,3,8,lightCol);rect(-11,1,3,9,main);rect(8,1,3,9,main);
 rect(-9,-10,18,17,lightCol);rect(-8,-9,16,15,edge);rect(-7,-8,14,13,main);rect(-5,-7,10,5,lightCol);rect(-5,-29+recoil,10,20,edge);rect(-3,-29+recoil,6,15,lightCol);rect(-6,-30+recoil,12,6,main);rect(-5,-30+recoil,10,2,lightCol);for(let j=-5;j<=5;j+=5){rect(j,8,3,4,'#1b2629');rect(j,9,3,1,lightCol)}
}if(enemy&&p.kind==='breacher'){rect(-5,-25,10,7,'#c8d3df');rect(-3,-27,6,4,'#586b7c');rect(-10,-5,4,13,'#c2d0db');rect(6,-5,4,13,'#c2d0db')}if(enemy&&p.kind==='gunner'){rect(-6,-24,3,14,'#dbc3ff');rect(3,-24,3,14,'#dbc3ff')}if(enemy&&p.kind==='hunter'){rect(-8,2,3,8,'#ffecac');rect(5,2,3,8,'#ffecac')}if(p.drop){ctx.strokeStyle=`rgba(255,209,94,${.35+.3*Math.sin(clock*10)})`;ctx.strokeRect(-w-2,-lh-3,w*2+4,lh*2+5)}ctx.restore();
if(enemy&&p.hp>1){rect(p.x-10,p.y-22,20,3,'#292320');rect(p.x-10,p.y-22,20*p.hp/p.max,3,'#e3a18a')}if(!enemy){ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillStyle=p.color;ctx.fillText('P'+p.id,p.x,p.y+26)}if(!enemy&&p.upgradeFx>0){ctx.strokeStyle=p.color;ctx.globalAlpha=Math.max(0,p.upgradeFx/1.35);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,25+(1.35-p.upgradeFx)*15,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}if(p.shield>0){ctx.strokeStyle='#9de9edbb';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,21+Math.sin(clock*8)*2,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#9de9ed10';ctx.fill()}}
function drawItem(i){if(i.life<3&&Math.floor(clock*6)%2===0)return;let a=Math.sin(clock*4+i.x)*2;ctx.save();ctx.translate(i.x,i.y+a);ctx.shadowColor=colors[i.type];ctx.shadowBlur=14;rect(-11,-11,22,22,'#1c2b21');ctx.strokeStyle=colors[i.type];ctx.lineWidth=2;ctx.strokeRect(-11,-11,22,22);ctx.shadowBlur=0;ctx.fillStyle=colors[i.type];ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(icons[i.type],0,0);ctx.restore()}
function render(){ctx.clearRect(0,0,W,H);ctx.save();if(shake>0)ctx.translate(Math.sin(clock*81)*shake,Math.cos(clock*99)*shake);ctx.drawImage(floor,0,0);for(let y=0;y<R;y++)for(let x=0;x<C;x++)if(grid[y][x]&&grid[y][x]!==4)cell(x,y,grid[y][x]);drawCore();for(let i of items)drawItem(i);for(let p of players)drawTank(p);for(let e of enemies)drawTank(e);for(let b of shots){if(theme.kind==='snow'||theme.kind==='desert'){ctx.strokeStyle='#342d38bb';ctx.lineWidth=b.tier===4?6:4.5;ctx.beginPath();ctx.moveTo(b.x-b.vx*.028,b.y-b.vy*.028);ctx.lineTo(b.x,b.y);ctx.stroke()}ctx.strokeStyle=b.team==='enemy'?'#ff8b67':'#ffdf95';ctx.lineWidth=b.tier===4?4:2.5;ctx.beginPath();ctx.moveTo(b.x-b.vx*.028,b.y-b.vy*.028);ctx.lineTo(b.x,b.y);ctx.stroke();rect(b.x-2,b.y-2,4,4,'#fff6ca')}for(let y=0;y<R;y++)for(let x=0;x<C;x++)if(grid[y][x]===4)vegetation(x,y);for(let p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);if(p.ring){ctx.beginPath();ctx.strokeStyle=p.color;ctx.lineWidth=3;ctx.arc(p.x,p.y,p.r*(1-p.life/p.max)+4,0,Math.PI*2);ctx.stroke()}else rect(p.x,p.y,p.size,p.size,p.color)}ctx.globalAlpha=1;if(flash>0){ctx.fillStyle='#ff624329';ctx.fillRect(0,0,W,H)}if(freeze>0){ctx.strokeStyle='#a5f8ee88';ctx.lineWidth=5;ctx.strokeRect(2,2,W-4,H-4)}ctx.restore()}
function menuState(){if(network&&typeof leaveRoom==='function')leaveRoom();state='menu';stage=1;mode=1;players=[newPlayer(1)];makeMap(1);enemies=[{x:64,y:90,dir:2,team:'enemy',kind:'heavy',hp:3,max:3,walk:0},{x:610,y:64,dir:2,team:'enemy',kind:'scout',hp:1,walk:0},{x:762,y:254,dir:3,team:'enemy',kind:'basic',hp:1,walk:0},{x:220,y:199,dir:1,team:'enemy',kind:'raider',hp:1,walk:0}];shots=[];items=[];particles=[];pending=0;freeze=0;fortify=0;transition=0;$('overlay').innerHTML=menuHTML;$('overlay').classList.remove('hidden');$('banner').classList.add('hidden');$('pause').disabled=true;$('restart').disabled=true;bindMenu();updateHUD(true)}
const menuHTML=$('overlay').innerHTML;
function bindMenu(){$('solo').onclick=()=>typeof requireNickname==='function'?requireNickname(()=>start(1)):start(1);if($('online'))$('online').onclick=()=>openOnlineMenu()}
function overlayMenu(title,subtitle,actions,results=''){$('overlay').innerHTML=`<div class="menu"><div class="menu-kicker"><span></span> IRON OUTPOST <span></span></div><div class="pause-title">${title}</div><p>${subtitle}</p>${results}<div>${actions.map(([id,label])=>`<button class="menu-action" id="${id}">${label}</button>`).join('')}</div></div>`;$('overlay').classList.remove('hidden')}
function pause(){if(network?.role==='guest'||state==='over'||state==='menu')return;if(state==='paused'){state='playing';$('overlay').classList.add('hidden');$('pause').innerHTML='Ⅱ <span>Pause</span>';keys.clear();updateHUD(true)}else{state='paused';keys.clear();$('pause').innerHTML='▶ <span>Resume</span>';overlayMenu('PAUSED','The defense will continue when you are ready.',[['resumeGame','Resume mission'],['retryGame','Restart campaign'],['returnMenu','Main menu']]);$('resumeGame').onclick=pause;$('retryGame').onclick=()=>start(mode);$('returnMenu').onclick=menuState;updateHUD(true)}}
function endGame(reason){if(state==='over')return;state='over';sfx('fail');keys.clear();$('banner').classList.add('hidden');$('pause').disabled=true;let total=players.reduce((s,p)=>s+p.score,0);overlayMenu('MISSION FAILED',reason,[['retryGame','Play again'],['returnMenu','Main menu']],`<div class="results"><div><small>SCORE</small><b>${pad(total)}</b></div><div><small>SECTOR</small><b>${String(stage).padStart(2,'0')}</b></div></div>`);$('retryGame').onclick=()=>start(mode);$('returnMenu').onclick=menuState;updateHUD(true)}
$('pause').onclick=pause;$('restart').onclick=()=>start(mode);$('sound').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('iron-outpost-muted',soundOn?'0':'1')}catch{}soundLabel();if(soundOn){audioInit();playSfx('pickup')}tickAudio()};$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
const keyDirections={w:0,arrowup:0,d:1,arrowright:1,s:2,arrowdown:2,a:3,arrowleft:3};
const controlKeys=new Set(['w','a','s','d',' ','arrowup','arrowdown','arrowleft','arrowright','escape']);
window.addEventListener('keydown',e=>{if(e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;let k=e.key.toLowerCase();if(!controlKeys.has(k))return;if(state==='playing'||state==='paused'){e.preventDefault();if(k==='escape'&&!e.repeat){pause();return}if(state==='playing'){if(!keys.has(k))keys.add(k);if(soundOn&&audioCtx?.state!=='running')audioInit()}}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));document.addEventListener('focusin',e=>{if(e.target?.matches?.('input,select,textarea,[contenteditable=true]'))keys.clear()});window.addEventListener('blur',()=>{keys.clear();if(state==='playing'&&!network)pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(state==='playing'&&!network)pause()}});for(let b of document.querySelectorAll('[data-key]')){let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(state==='playing'){if(!keys.has(k))keys.add(k);if(soundOn&&audioCtx?.state!=='running')audioInit()}});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(k))}
function loop(t){let dt=Math.min(.034,(t-last)/1000||.016);last=t;try{gamepads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{gamepads=[]}if(network?.role==='guest'){clock+=dt;if(typeof guestRenderTick==='function')guestRenderTick(dt)}else update(dt);if(typeof onlineTick==='function')onlineTick(dt);tickAudio();render();requestAnimationFrame(loop)}
menuState();requestAnimationFrame(loop);
