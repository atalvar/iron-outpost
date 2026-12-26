'use strict';
// Screens and controls: status bar, home screen, sheets (sectors, garage, times, guide) and touch controls.
const icon=n=>`<svg><use href="#i-${n}"/></svg>`,shortTime=ms=>{const s=Math.floor(ms/10)/100;return s<60?s.toFixed(2):Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0')},goalTime=ms=>ms<60000?ms/1000+'s':Math.floor(ms/60000)+':'+String(ms/1000%60).padStart(2,'0');
let progress={},sheetKind='',hudSeen={};
try{progress=JSON.parse(localStorage.getItem('iron-outpost-progress'))||{}}catch{}
const openSectors=()=>Math.min(SECTOR_COUNT,Math.max(0,...Object.keys(progress).map(Number).filter(Number.isFinite))+1);
const medalOf=n=>progress[n]?medalFor(n,progress[n]):-1;
const put=(id,text)=>{if(hudSeen[id]!==text){hudSeen[id]=text;$(id).textContent=text}},paint=(id,html)=>{if(hudSeen[id]!==html){hudSeen[id]=html;$(id).innerHTML=html}};
const pips=(n,of)=>'<span class="pips">'+Array.from({length:of},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')+'</span>';
function drawHUD(){
  const b=document.body.classList;b.toggle('menu-open',!$('overlay').classList.contains('hidden'));b.toggle('in-play',state==='playing');b.toggle('duo',players.length>1);
  put('sectorTime',shortTime(clearTime??Math.round(elapsed*1000)));put('hostiles',String(state==='menu'?waveSize(stage,1):enemies.filter(e=>!e.dead).length+pending));
  paint('health',Array.from({length:base.max},(_,i)=>`<i class="${i<base.hp?'':'off'}"></i>`).join(''));$('health').classList.toggle('low',base.hp<=2);
  const safe=s=>String(s).replace(/[<>&"]/g,'');
  paint('hudPlayers',players.map(p=>`<div class="pilot${p.dead?' out':''}" style="--pc:${TANK_COLORS[(p.look||PLAIN_LOOKS[p.id-1]).color][1]}">${players.length>1?`<b title="${safe(displayPilotName(p.id))}">P${p.id}</b>`:''}<span class="stat" title="Lives">${icon('heart')}${p.lives}</span><span class="stat" title="Cannon">${icon('gun')}${pips(p.tier,4)}</span><span class="stat" title="Speed">${icon('fast')}${pips((p.speedLevel||0)+1,4)}</span></div>`).join(''));
  put('sectorNumber','Sector '+stage);put('sectorTitle',sectorName(stage));put('biome',theme.name);
  const won=medalOf(stage);
  paint('medalRow',medalTimes(stage,mode).map((t,i)=>`<div class="${won===i?'won':''}" title="${['Gold','Silver','Bronze'][i]}"><i class="medal m${i}"></i>${goalTime(t)}</div>`).join(''));
  if($('pickName')){hudSeen.pick!==stage+':'+won&&(hudSeen.pick=stage+':'+won,$('pickNumber').textContent='Sector '+stage,$('pickName').textContent=sectorName(stage),$('pickMedals').innerHTML=progress[stage]?`<i class="medal m${won}"></i> ${shortTime(progress[stage])}`:`<i class="medal m0"></i> ${goalTime(medalTimes(stage)[0])}`);$('prevSector').disabled=stage<=1;$('nextSector').disabled=stage>=openSectors()}
}
// --- sector cleared: save the best solo time and unlock the next one
function onSectorClear(){
  const medal=medalFor(stage,clearTime,mode),before=progress[stage];
  if(mode===1){if(!before||clearTime<before)progress[stage]=clearTime}else progress[stage]??=clearTime;
  try{localStorage.setItem('iron-outpost-progress',JSON.stringify(progress))}catch{}
  $('banner').innerHTML=(medal>=0?`<i class="medal m${medal}"></i>${['Gold','Silver','Bronze'][medal]}! `:'Sector secured · ')+shortTime(clearTime);
}
// --- home
function bindHome(){
  hudSeen.pick=null;const step=d=>()=>{const n=clamp(stage+d,1,openSectors());if(n!==stage)chooseSector(n)};
  $('prevSector').onclick=step(-1);$('nextSector').onclick=step(1);$('pickSector').onclick=$('openSectors').onclick=()=>openSheet('sectors');$('openGarage').onclick=()=>openSheet('garage');$('openBoard').onclick=()=>openSheet('board');
  bindLoudness($('overlay'));drawHUD();
}
function bindOverlay(){const l=document.createElement('label');l.className='loud';l.innerHTML=icon('music')+'<input type="range" class="music-level" min="0" max="100" aria-label="Music loudness">';$('overlay').querySelector('.menu').append(l);bindLoudness(l);drawHUD()}
function bindLoudness(root){for(const i of root.querySelectorAll('.music-level')){i.value=musicOn?musicLevel*100:0;i.oninput=()=>{musicLevel=i.value/100;musicOn=musicLevel>0;audioInit();saveSound()}}}
function saveSound(){try{localStorage.setItem('iron-outpost-music',musicOn?'1':'0');localStorage.setItem('iron-outpost-music-level',String(musicLevel));localStorage.setItem('iron-outpost-muted',soundOn?'0':'1')}catch{}for(const[id,on]of[['music',musicOn],['sound',soundOn]]){$(id).classList.toggle('off',!on);$(id).setAttribute('aria-pressed',on)}}
$('music').onclick=()=>{musicOn=!musicOn;if(musicOn&&!musicLevel)musicLevel=.35;audioInit();saveSound();bindLoudness(document);$('music').blur()};
$('sound').onclick=()=>{soundOn=!soundOn;saveSound();audioInit();if(soundOn)playSfx('pickup');tickAudio();$('sound').blur()};
$('full').onclick=()=>{$('full').blur();if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
$('help').onclick=()=>{$('help').blur();if(state==='playing'&&!network)pause();openSheet('guide')};
// --- sheets
const SHEETS={
  sectors(body){const last=openSectors();body.innerHTML='<div class="sector-grid">'+Array.from({length:SECTOR_COUNT},(_,i)=>{const n=i+1,m=medalOf(n);return `<button data-n="${n}" title="${sectorName(n)}" style="--tile:linear-gradient(150deg,${THEMES[i].floor[0]},${THEMES[i].floor[1]})" class="${n===stage?'here ':''}${n%10===0?'boss':''}" ${n>last?'disabled':''}>${n}${n>last?icon('lock'):`<i class="medal m${m}"></i>`}</button>`}).join('')+'</div>';for(const b of body.querySelectorAll('button'))b.onclick=()=>{chooseSector(+b.dataset.n);closeSheet()}},
  garage(body){body.innerHTML=`<div class="garage"><div class="show"><canvas id="showroom"></canvas><button id="dice" class="icon" aria-label="Surprise me" title="Surprise me">${icon('dice')}</button></div><div class="garage-right"><div class="chips" id="chips"></div><div class="opts" id="opts"></div></div></div>`;$('dice').onclick=()=>{wear(Object.fromEntries(Object.keys(PARTS).map(k=>[k,Math.floor(Math.random()*PARTS[k].o.length)])))};fillGarage();requestAnimationFrame(showroom)},
  board(body){body.append($('recordPanel'));loadRecords(true)},
  guide(body){const row=(mark,color,text)=>`<div><b style="color:${color}">${mark}</b>${text}</div>`;body.innerHTML='<div class="guide">'+[['upgrade','Better cannon'],['speed','Faster tank'],['shield','Shield'],['blast','Bomb: destroys all enemies'],['freeze','Freezes enemies'],['life','Extra life'],['fortify','Repairs the core']].map(([k,t])=>row(k==='blast'?icon('bomb'):icons[k],colors[k],t)).join('')+row('●','#ff6a52','Barrel: shoot it, stand clear')+row('»','#f0bd5a','Belt: fast one way, slow the other')+row('▤','#ffc93c','Gate: opens and closes')+row('◆','#de9856','Hunter: fast, chases you')+row('◆','#c39aea','Gunner: fires quickly')+row('◆','#c8d3df','Breacher: breaks steel')+row('◆','#8fc0ea','Warden: shielded in front')+row('★','#ff8468','Boss: every 10th sector')+'</div>'}
};
function openSheet(kind){sheetKind=kind;$('sheetTitle').textContent={sectors:'Sectors',garage:'Garage',board:sectorName(stage),guide:'Guide'}[kind];$('sheet').dataset.kind=kind;SHEETS[kind]($('sheetBody'));$('sheet').classList.remove('hidden');document.body.classList.add('sheet-open')}
function closeSheet(){if(!sheetKind)return;if(sheetKind==='board')$('gameSidebar').insertBefore($('recordPanel'),$('gameSidebar').querySelector('.keys'));sheetKind='';$('sheetBody').replaceChildren();$('sheet').classList.add('hidden');document.body.classList.remove('sheet-open')}
$('sheetClose').onclick=closeSheet;
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetKind){e.stopImmediatePropagation();closeSheet()}},true);
// --- garage: one part at a time, so it never scrolls
let garagePart='hull';
function wear(l){look=cleanLook(l);try{localStorage.setItem('iron-outpost-look',JSON.stringify(look))}catch{}if(state==='menu'&&players[0])players[0].look=look;audioInit();playSfx('pickup');fillGarage();drawHUD()}
function garageButton(part,i){
  const b=document.createElement('button'),name=PARTS[part].o[i];b.title=name;b.setAttribute('aria-label',PARTS[part].label+': '+name);b.setAttribute('aria-pressed',look[part]===i);
  if(part==='color'||part==='tint'){const s=document.createElement('i');s.style.background=part==='color'?TANK_COLORS[i][1]:i?TANK_COLORS[i-1][1]:shade(TANK_COLORS[look.color][1],-.24);b.append(s);if(part==='tint')b.className='dot'}
  else{const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d'),[k,y]={badge:[5.5,62],top:[3.4,58],turret:[4.4,62],gun:[2.9,86]}[part]||[2.9,62];x.translate(60,y);x.scale(k,k);if(part==='top'&&i!==4)x.translate(-5,0);paintTank(x,{...look,[part]:i});b.append(c)}
  b.onclick=()=>{const at=[...$('opts').querySelectorAll('button')].indexOf(b);wear({...look,[part]:i});$('opts').querySelectorAll('button')[at].focus({preventScroll:true})};return b;
}
function fillGarage(){
  const each=k=>PARTS[k].o.map((_,i)=>garageButton(k,i)),sub=PARTS[garagePart].ink;
  $('chips').replaceChildren(...Object.keys(PARTS).filter(k=>!PARTS[k].sub).map(k=>{const b=document.createElement('button');b.textContent=PARTS[k].label;b.setAttribute('aria-pressed',k===garagePart);b.onclick=()=>{garagePart=k;fillGarage()};return b}));
  $('opts').replaceChildren(...each(garagePart));if(sub){const d=document.createElement('div');d.className='dots';d.append(...each(sub));$('opts').append(d)}
}
function showroom(t){
  const c=$('showroom');if(!c)return;const w=c.clientWidth*2,h=c.clientHeight*2;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const x=c.getContext('2d'),k=Math.min(w,h)/48;x.fillStyle=theme.floor[0];x.fillRect(0,0,w,h);x.fillStyle=theme.floor[1];for(let y=((t*.03*k/2)%(12*k))-12*k;y<h;y+=12*k)x.fillRect(0,y,w,6*k);
  x.save();x.translate(w/2,h/2+k*2);x.scale(k,k);x.fillStyle='#0005';x.fillRect(-13,-12,30,31);paintTank(x,look,1,t*.03,0,0);x.restore();requestAnimationFrame(showroom);
}
// --- touch: slide a thumb on the round pad to steer, hold the red button to fire
const PAD_KEYS=['w','d','s','a'];
function steer(dir){const pad=$('dpad');if(pad.dataset.dir===String(dir))return;for(const k of PAD_KEYS)keys.delete(k);pad.dataset.dir=dir;if(dir>=0&&state==='playing')keys.add(PAD_KEYS[dir])}
function padMove(e){const r=$('dpad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.hypot(x,y)<r.width*.09)return;steer(Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0))}
let padFinger=null;
$('dpad').addEventListener('pointerdown',e=>{e.preventDefault();padFinger=e.pointerId;$('dpad').setPointerCapture(e.pointerId);audioInit();padMove(e)});
$('dpad').addEventListener('pointermove',e=>{if(e.pointerId===padFinger)padMove(e)});
for(const type of['pointerup','pointercancel','lostpointercapture'])$('dpad').addEventListener(type,e=>{if(e.pointerId===padFinger){padFinger=null;steer(-1)}});
$('fire').addEventListener('pointerdown',e=>{e.preventDefault();$('fire').setPointerCapture(e.pointerId);$('fire').classList.add('down');if(state==='playing')keys.add(' ')});
for(const type of['pointerup','pointercancel','lostpointercapture'])$('fire').addEventListener(type,()=>{$('fire').classList.remove('down');keys.delete(' ')});
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('phone'))e.preventDefault()});
function fitScreen(){const phone=matchMedia('(pointer:coarse)').matches||innerWidth<760||innerHeight<440;if(!phone&&sheetKind==='board')closeSheet();document.body.classList.toggle('phone',phone)}
window.addEventListener('resize',fitScreen);fitScreen();
chosenSector=openSectors();if(state==='menu')chooseSector(chosenSector);saveSound();bindHome();
