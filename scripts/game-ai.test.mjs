import {readFile} from 'node:fs/promises';import vm from 'node:vm';import assert from 'node:assert/strict';
const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true}});const nodes={};function el(id){return nodes[id]??={id,innerHTML:'',textContent:'',disabled:false,classList:{add(){},remove(){},toggle(){}},querySelectorAll(){return Array.from({length:5},()=>el(Math.random()))},getContext(){return ctx},addEventListener(){}}}let randomSeed=41021;const testMath=Object.create(Math);testMath.random=()=>{randomSeed=(Math.imul(randomSeed,1664525)+1013904223)|0;return (randomSeed>>>0)/4294967296};const events={};const sandbox={Math:testMath,document:{getElementById:el,createElement:()=>el(Math.random()),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(type,fn){events[type]=fn}},location:{hostname:'example.invalid',search:''},URLSearchParams,Date,navigator:{},localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame(){},console};vm.createContext(sandbox);for(const file of ['sectors.js','game.js','look.js'])vm.runInContext(await readFile(new URL('../public/'+file,import.meta.url),'utf8'),sandbox);const run=s=>vm.runInContext(s,sandbox);
run('start(1);');assert.equal(run('mode'),1);assert.equal(run('base.y'),584);assert(run('grid[37][22]===1&&grid[37][29]===1&&grid[37][26]===0'));assert(run('passable(players[0].x,players[0].y,players[0])'));run('keys.add("arrowup");');assert.equal(run('readControlInput().dir'),0);run('keys.clear();keys.add("d");keys.add(" ")');assert.equal(run('readControlInput().dir'),1);assert(run('readControlInput().fire'));run('keys.clear();keys.add("enter")');assert(!run('readControlInput().fire'));run('keys.clear();start(2)');assert.equal(run('mode'),1);run('network={role:"host"};start(2);');assert.equal(run('players.length'),2);run('network=null;start(1);');
// Controlled maze: a steel band with one open route requires a significant detour.
const setup=`start(1);players=[];enemies=[];shots=[];pending=0;base={x:416,y:584,hp:500,max:500};grid=Array.from({length:R},()=>Array(C).fill(0));elapsed=0;let testEnemy={netId:123,navWanderEligible:false,x:416,y:32,dir:2,team:'enemy',kind:'basic',hp:1,max:1,tier:1,cd:0,walk:0,spawn:0,dead:false,navPath:[]};enemies=[testEnemy];`;
run(setup+'for(let x=8;x<48;x++)grid[10][x]=2;');assert(run('pathToCore(testEnemy,navId(testEnemy.x,testEnemy.y)).some(id=>navX(id)<128||navX(id)>768)'));
run('for(let i=0;i<2400;i++){elapsed+=.016;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-.016);enemyAI(testEnemy,.016);for(let b of shots){b.life-=.016;if(b.life>0)updateBullet(b,.016)}shots=shots.filter(b=>b.life>0)}');console.log('Steel detour result',run('JSON.stringify({x:testEnemy.x,y:testEnemy.y,baseHp:base.hp})'));assert(run('testEnemy.y>430&&base.hp<500'));
// A full masonry belt must be deliberately shot through.
run(`grid=Array.from({length:R},()=>Array(C).fill(0)); for(let x=0;x<C;x++)grid[8][x]=1;testEnemy={netId:3,navWanderEligible:false,x:416,y:32,dir:2,team:'enemy',kind:'basic',hp:1,max:1,tier:1,cd:0,walk:0,spawn:0,dead:false,navPath:[]};enemies=[testEnemy];shots=[];base.hp=500;base.hitCooldown=0;elapsed=0;`);run('for(let i=0;i<2000;i++){elapsed+=.016;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-.016);enemyAI(testEnemy,.016);for(let b of shots){b.life-=.016;if(b.life>0)updateBullet(b,.016)}shots=shots.filter(b=>b.life>0)}');console.log('Masonry breach result',run('JSON.stringify({x:testEnemy.x,y:testEnemy.y,bricks:grid[8].filter(v=>v===1).length,baseHp:base.hp})'));assert(run('testEnemy.y>420&&grid[8].filter(v=>v===1).length<52&&base.hp<500'));
// Reinforced walls: only the new breacher can plan through and destroy the sealed band.
run(`grid=Array.from({length:R},()=>Array(C).fill(0));for(let x=0;x<C;x++)grid[8][x]=2;testEnemy={netId:4,navWanderEligible:false,x:416,y:32,dir:2,team:'enemy',kind:'breacher',hp:2,max:2,tier:4,cd:0,walk:0,spawn:0,dead:false,navPath:[]};enemies=[testEnemy];shots=[];base.hp=500;base.hitCooldown=0;elapsed=0;`);run('for(let i=0;i<2400;i++){elapsed+=.016;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-.016);enemyAI(testEnemy,.016);for(let b of shots){b.life-=.016;if(b.life>0)updateBullet(b,.016)}shots=shots.filter(b=>b.life>0)}');console.log('Breacher result',run('JSON.stringify({x:testEnemy.x,y:testEnemy.y,steel:grid[8].filter(v=>v===2).length,baseHp:base.hp})'));assert(run('testEnemy.y>410&&grid[8].filter(v=>v===2).length<52&&base.hp<500'));
// Real generated maps: enemies must advance through dense terrain in several sectors.
for(let stage=1;stage<=6;stage++){run(`start(1);setStage(${stage});players=[];enemies=[];shots=[];pending=0;base.hp=500;base.max=500;elapsed=0;testEnemy={netId:${stage},navWanderEligible:false,x:416,y:32,dir:2,team:'enemy',kind:'basic',hp:1,max:1,tier:1,cd:0,walk:0,spawn:0,dead:false,navPath:[]};enemies=[testEnemy];`);const density=run('grid.flat().filter(x=>x!==0).length/(C*R)');assert(density>.27);run('for(let i=0;i<3600;i++){elapsed+=.016;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-.016);enemyAI(testEnemy,.016);for(let b of shots){b.life-=.016;if(b.life>0)updateBullet(b,.016)}shots=shots.filter(b=>b.life>0)}');let stats=run('({y:testEnemy.y,x:testEnemy.x,hp:base.hp})');console.log('Sector',stage,'density',density.toFixed(2),JSON.stringify(stats));assert(stats.y>360&&stats.hp<500);}
console.log('Smart navigation, wall breaching, denser maps, controls, online-only co-op and base alignment tests passed.');
for(let stage=1;stage<=24;stage++){run(`network={role:'host'};start(2);setStage(${stage});`);assert(run('players.every(p=>passable(p.x,p.y,p)&&passable(p.x,p.y-10,p))'));assert(run('perimeter.every(([x,y])=>grid[y][x]===1)'));assert(run('grid[37][24]===0&&grid[37][27]===0'));assert(run('grid.flat().includes(4)&&grid.flat().includes(3)'));if([1,5].includes((stage-1)%6))assert(run('grid.flat().includes(5)'));}
run('network=null;start(1);players=[];base.hp=500;base.max=500;');run('for(let i=0;i<6000;i++)update(.016);');console.log('Full wave simulation',run('JSON.stringify({enemies:enemies.map(e=>({kind:e.kind,x:Math.round(e.x),y:Math.round(e.y)})),hp:base.hp,pending})'));assert(run('base.hp<500&&enemies.every(e=>e.y>250)'));console.log('24 sector layout and multi-enemy wave checks passed.');
// Difficulty and progression regressions: player has time to react, and early supplies improve the tank.
run('network=null;start(1);');assert.equal(run('players[0].lives'),4);assert.equal(run('base.hp'),6);assert.equal(run('pending'),11);assert(run('spawnTimer>=2&&spawnTimer<3'));run('spawnEnemy();');assert(run('enemies[0].drop'));run('killEnemy(enemies[0],players[0]);');assert.equal(run('items[0].type'),'upgrade');run('collect(players[0],items[0])');assert.equal(run('players[0].tier'),2);assert(run('players[0].upgradeFx>0'));run('drawTank(players[0]);collect(players[0],{type:"upgrade",life:1});drawTank(players[0]);collect(players[0],{type:"upgrade",life:1});drawTank(players[0]);');assert.equal(run('players[0].tier'),4);run('players[0].shield=0;damagePlayer(players[0]);');assert.equal(run('players[0].tier'),3);assert.equal(run('players[0].lives'),3);
run('start(1);');run('for(let i=0;i<5;i++){let b={x:416,y:560,vx:0,vy:245,team:"enemy",tier:1,life:2};grid[34][25]=0;grid[34][26]=0;updateBullet(b,.024)}');assert.equal(run('base.hp'),5);assert(run('base.hitCooldown>0'));
let layouts=new Set(),biomes=new Set();for(let stage=1;stage<=6;stage++){run(`start(1);setStage(${stage});render()`);layouts.add(run('grid.map(r=>r.join(\'\')).join(\'\')'));biomes.add(run('theme.kind'));}assert.equal(layouts.size,6);assert.equal(biomes.size,6);console.log('Six environments, power-up visuals, rebalanced opening wave and core damage cooldown verified.');
// Vertical impacts clear two adjacent bricks, never a second row behind them.
run(`start(1);players=[];enemies=[];shots=[];grid=Array.from({length:R},()=>Array(C).fill(0));grid[8][7]=grid[8][8]=grid[9][7]=grid[9][8]=1;let pairShot={x:128,y:112,vx:0,vy:360,team:'player',tier:1,life:2};updateBullet(pairShot,.065);`);assert.equal(run('grid[8][7]+grid[8][8]'),0);assert.equal(run('grid[9][7]+grid[9][8]'),2);
// Horizontal shots remove two vertically neighboring tiles, with steel rules preserved.
run(`grid=Array.from({length:R},()=>Array(C).fill(0));grid[10][10]=grid[11][10]=1;pairShot={x:144,y:176,vx:360,vy:0,team:'enemy',tier:1,life:2};updateBullet(pairShot,.065);`);assert.equal(run('grid[10][10]+grid[11][10]'),0);
run(`grid[10][10]=grid[11][10]=2;pairShot={x:144,y:176,vx:360,vy:0,team:'player',tier:1,life:2};updateBullet(pairShot,.065);`);assert.equal(run('grid[10][10]+grid[11][10]'),4);run(`pairShot={x:144,y:176,vx:360,vy:0,team:'player',tier:4,life:2};updateBullet(pairShot,.065);`);assert.equal(run('grid[10][10]+grid[11][10]'),0);
// The hull, not the protruding cannon, is the hitbox. Rounded corners reject grazes.
run(`start(1);grid=Array.from({length:R},()=>Array(C).fill(0));enemies=[];let pbox=players[0];pbox.x=128;pbox.y=200;pbox.dir=0;`);assert(run('hitTank(128,200,pbox)'));assert(!run('hitTank(128,176,pbox)'));assert(!run('hitTank(141,214,pbox)'));assert(run('hitTank(128,214,pbox)'));run('pbox.dir=1');assert(run('hitTank(142,200,pbox)'));assert(!run('hitTank(128,215,pbox)'));
run(`for(let y=4;y<22;y++){grid[y][6]=2;grid[y][9]=2}pbox.dir=0;`);assert(run('passable(128,200,pbox)'));assert(!run('passable(111,200,pbox)'));run('for(let i=0;i<30;i++)moveTank(pbox,0,138,.016)');assert(run('pbox.y<150'));assert.equal(run('pbox.x'),128);
// Independent route profiles pick different routes, but still route to the command core.
run(`start(1);players=[];enemies=[];grid=Array.from({length:R},()=>Array(C).fill(0));for(let x=14;x<38;x++)grid[10][x]=2;let testPaths=new Set();for(let i=0;i<9;i++){let t={x:416,y:32,dir:2,team:'enemy',kind:'basic',navSeed:12345+i*5417,navStyle:i%2?'breach':'flank',navSide:i%3,navWanderEligible:false};testPaths.add(pathToCore(t,navId(t.x,t.y)).join(','))}`);assert(run('testPaths.size>=3'));
// A short wandering tank should resume its base-directed route within a few seconds.
run(`grid=Array.from({length:R},()=>Array(C).fill(0));testEnemy={netId:99,x:416,y:160,dir:2,team:'enemy',kind:'basic',hp:1,max:1,tier:1,cd:0,walk:0,spawn:0,dead:false,navPath:[],navWanderEligible:true,navWanderAt:0,navStyle:'flank',navSeed:3141,navSide:1};enemies=[testEnemy];players=[];shots=[];base.hp=500;base.hitCooldown=0;elapsed=0;enemyAI(testEnemy,.016);`);assert(run('testEnemy.navWanderUsed&&testEnemy.navWanderUntil>0'));run(`for(let i=0;i<2400;i++){elapsed+=.016;base.hitCooldown=Math.max(0,(base.hitCooldown||0)-.016);enemyAI(testEnemy,.016);for(let b of shots){b.life-=.016;if(b.life>0)updateBullet(b,.016)}shots=shots.filter(b=>b.life>0)}`);assert.equal(run('testEnemy.navWanderUntil'),0);assert(run('testEnemy.y>430&&base.hp<500'));
run(`start(1);let spawnXs=new Set();for(let i=0;i<10;i++){enemies=[];pending=1;spawnEnemy();spawnXs.add(enemies[0].x)}`);assert(run('spawnXs.size>=4'));console.log('Two-block impacts, steel rules, rounded oriented hull hitboxes, alternate routes, bounded wandering, and randomized spawn locations passed.');
// Overlapping keys: most recently pressed wins; repeats do not steal priority;
// releasing a direction resumes the previous held key without interrupting fire.
run('network=null;start(1)');
function key(type,key,repeat=false){events[type]({key,repeat,preventDefault(){}})}
key('keydown','ArrowUp');key('keydown','ArrowRight');key('keydown',' ');assert.equal(run('readControlInput().dir'),1);
key('keydown','ArrowUp',true);assert.equal(run('readControlInput().dir'),1);
key('keydown','ArrowDown');key('keydown','ArrowLeft');assert.equal(run('readControlInput().dir'),3);assert(run('readControlInput().fire'));
key('keyup','ArrowLeft');assert.equal(run('readControlInput().dir'),2);key('keyup','ArrowDown');assert.equal(run('readControlInput().dir'),1);key('keyup','ArrowRight');assert.equal(run('readControlInput().dir'),0);key('keyup','ArrowUp');assert.equal(run('readControlInput().dir'),-1);assert(run('readControlInput().fire'));key('keyup',' ');assert(!run('readControlInput().fire'));
// Terrain uses a stable grid footprint facing any direction, with exact wall stopping and clean turns.
run('start(1);grid=Array.from({length:R},()=>Array(C).fill(0));enemies=[];pbox=players[0];pbox.x=128;pbox.y=180;pbox.dir=0;grid[8][7]=grid[8][8]=1;for(let i=0;i<60;i++)moveTank(pbox,0,138,.016)');
assert(Math.abs(run('pbox.y')-157)<.02);assert.equal(run('pbox.x'),128);assert(run('passable(pbox.x,pbox.y,pbox,undefined,1)'));
run('for(let i=0;i<20;i++)moveTank(pbox,1,138,.016)');assert(run('pbox.x>160&&pbox.dir===1'));
run('grid=Array.from({length:R},()=>Array(C).fill(0));pbox.x=123;pbox.y=192;pbox.dir=1;for(let i=0;i<20;i++)moveTank(pbox,0,138,.016)');assert.equal(run('pbox.x'),123);assert(run('pbox.y<172'));
// Point-blank fire cannot skip thin walls. Shots affect the first paired layer regardless of direction.
run('grid=Array.from({length:R},()=>Array(C).fill(0));pbox.x=128;pbox.y=157;pbox.dir=0;pbox.cd=0;grid[8][7]=grid[8][8]=grid[7][7]=grid[7][8]=1;shots=[];shoot(pbox);updateBullet(shots[0],.016)');assert.equal(run('grid[8][7]+grid[8][8]'),0);assert.equal(run('grid[7][7]+grid[7][8]'),2);
run('grid=Array.from({length:R},()=>Array(C).fill(0));grid[8][7]=grid[8][6]=grid[8][8]=1;pairShot={x:125,y:115,vx:0,vy:360,team:"player",tier:1,life:2};updateBullet(pairShot,.065)');assert.equal(run('grid[8][6]'),1);assert.equal(run('grid[8][7]+grid[8][8]'),0);
run('grid=Array.from({length:R},()=>Array(C).fill(0));grid[8][7]=1;grid[8][8]=2;pairShot={x:132,y:115,vx:0,vy:360,team:"player",tier:1,life:2};updateBullet(pairShot,.065)');assert.equal(run('grid[8][7]'),1);assert.equal(run('grid[8][8]'),2);
// Every pickup has a monotonic event ID, allowing online guests to hear all supply types once.
run('start(1);let pickupIds=[];for(let type of pickups){collect(players[0],{type,life:1});pickupIds.push(players[0].lastPickup)}');assert(run('pickupIds.every((id,i)=>i===0||id>pickupIds[i-1])'));
vm.runInContext(await readFile(new URL('../public/online.js',import.meta.url),'utf8'),sandbox);
run('network={role:"host"};start(2);let audioEvents=[];sfx=t=>audioEvents.push(t);let guest={lastSeq:-1,started:false};let host={seq:0};let initial=snapshot(host);delete initial.soundEvents;receiveSnapshot(guest,initial);let newer=JSON.parse(JSON.stringify(initial));newer.seq++;newer.players[1].lastPickup=1000;receiveSnapshot(guest,newer);receiveSnapshot(guest,newer);');assert.equal(run('audioEvents.filter(t=>t==="pickup").length'),1);
run('newer=JSON.parse(JSON.stringify(newer));newer.seq++;newer.players[1].lastPickup++;receiveSnapshot(guest,newer)');assert.equal(run('audioEvents.filter(t=>t==="pickup").length'),2);
console.log('Overlapping direction keys, grid-aligned turns, flush wall stops, point-blank impacts, consistent paired tiles, and guest pickup audio events passed.');
// New audio bank: each waveform is finite, bounded, and genuinely distinct.
// Every sound has a useful peak and an envelope that returns toward zero.
run('let soundPeaks=Object.fromEntries(Object.entries(CHIP_EFFECTS).map(([k,v])=>[k,Math.max(...chipWave(v).map(Math.abs))]));');
assert(run('Object.values(soundPeaks).every(v=>v>.1&&v<=1)'));
for(const name of ['shoot','brick','steel','boom','pickup','shield','coreBoom'])assert(run(`chipWave(CHIP_EFFECTS['${name}']).every(Number.isFinite)`));
assert(run('Math.abs(chipWave(CHIP_EFFECTS.shoot).at(-1))<.05'));
assert(run('chipWave(CHIP_EFFECTS.brick).join(",")!==chipWave(CHIP_EFFECTS.steel).join(",")'));
assert(run('Math.abs(chipMotorWave()[0]-chipMotorWave().at(-1))<.01'));
// Test the audio graph with a lightweight Web Audio stand-in.
run(`let played=0,resumed=0,stopped=0;
function param(){return {value:0,setTargetAtTime(v){this.value=v}}}
function node(){return {connect(){},disconnect(){},gain:param(),playbackRate:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),start(){played++},stop(){stopped++}}}
window.AudioContext=class{constructor(){this.currentTime=1;this.state='running';this.destination={}}createGain(){return node()}createDynamicsCompressor(){return node()}createBuffer(c,n,rate){let a=new Float32Array(n);return{getChannelData(){return a},duration:n/rate}}createBufferSource(){return node()}resume(){resumed++;return Promise.resolve()}}
audioCtx=null;chipBus=null;chipEngine=null;chipEngineGain=null;soundOn=true;audioInit();`);
assert(run('chipBuffers.size===Object.keys(CHIP_EFFECTS).length&&played===1&&resumed===1'));
run('playSfx("shoot");playSfx("shoot");playSfx("brick");playSfx("steel")');assert.equal(run('played'),4);
run('state="playing";network=null;players[0].move=1;tickAudio()');assert(run('chipEngineGain.gain.value>.06'));
run('soundOn=false;tickAudio();playSfx("pickup")');assert.equal(run('played'),4);assert(run('chipEngineGain.gain.value===0&&chipBus.gain.value===0'));
run('soundOn=true;state="paused";tickAudio()');assert(run('chipEngineGain.gain.value===0&&chipBus.gain.value>0'));
// New snapshot cue stream: even a muted host sends a pickup and impacts,
// and a guest receives each event exactly once across repeated snapshots.
run('let originalRecord=sfx;'); // restore real sound recording in this VM via equivalent game script function below
// The earlier compatibility test temporarily replaced sfx; re-read only that function.
const gameText=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
vm.runInContext(gameText.slice(gameText.indexOf('function sfx(type)'),gameText.indexOf('function tickAudio()')),sandbox);
run('network={role:"host"};start(2);let n7host={seq:0};let n7guest={lastSeq:-1,started:false};let baseline7=JSON.parse(JSON.stringify(snapshot(n7host)));network={role:"guest"};receiveSnapshot(n7guest,baseline7);network={role:"host"};soundOn=false;sfx("pickup");sfx("steel");sfx("brick");let frame7=JSON.parse(JSON.stringify(snapshot(n7host)));');
assert(run('frame7.soundEvents.map(e=>e.type).slice(-3).join(",")==="pickup,steel,brick"'));
run('network={role:"guest"};let guestCues=[];sfx=t=>guestCues.push(t);receiveSnapshot(n7guest,frame7);frame7.seq++;receiveSnapshot(n7guest,frame7);');
assert.equal(run('guestCues.join(",")'),'pickup,steel,brick');
console.log('Chip waveform bank, loop continuity, audio graph, mute behavior and deduplicated co-op event delivery passed.');
// Initial speed is slower, separate mobility upgrades are capped, and survive sector transitions.
run('network=null;start(1);');assert.equal(run('playerSpeed(players[0])'),104);assert.equal(run('players[0].speedLevel'),0);
run('collect(players[0],{type:"upgrade",life:1})');assert.equal(run('playerSpeed(players[0])'),104);
run('collect(players[0],{type:"speed",life:1})');assert.equal(run('playerSpeed(players[0])'),120);
run('for(let i=0;i<5;i++)collect(players[0],{type:"speed",life:1})');assert.equal(run('playerSpeed(players[0])'),152);
run('setStage(2,true)');assert.equal(run('playerSpeed(players[0])'),152);
run('players[0].shield=0;damagePlayer(players[0])');assert.equal(run('playerSpeed(players[0])'),136);
// Facing changes should never make a valid tank position invalid, and open turns preserve the cross-axis.
run('start(1);grid=Array.from({length:R},()=>Array(C).fill(0));pbox=players[0];pbox.x=123;pbox.y=192;pbox.dir=1;moveTank(pbox,0,104,.016)');
assert.equal(run('pbox.x'),123);assert(run('pbox.y<192&&pbox.dir===0'));
run('grid[8][7]=grid[8][8]=1;pbox.x=128;pbox.y=157;for(let i=0;i<20;i++)moveTank(pbox,0,104,.016)');
assert(Math.abs(run('pbox.y')-157)<.02);assert.equal(run('pbox.x'),128);
// A tiny offset at a narrow passage can be corrected automatically.
run('grid=Array.from({length:R},()=>Array(C).fill(0));for(let y=5;y<10;y++){grid[y][6]=2;grid[y][9]=2}pbox.x=123;pbox.y=174;pbox.dir=0;for(let i=0;i<40;i++)moveTank(pbox,0,104,.016)');
assert(run('pbox.y<135&&pbox.x>=125&&pbox.x<=131'));
// Stage timer freezes after a clear, pause excludes gameplay time, and each sector plays its opening cue.
run('network=null;let stageCues=[];sfx=t=>stageCues.push(t);start(1);elapsed=24.126;pending=0;enemies=[];update(.016);');
assert.equal(run('clearTime'),24142);assert.equal(run('formatClearTime(clearTime)'),'00:24.14');run('update(.5)');assert.equal(run('clearTime'),24142);
run('setStage(2,true)');assert.equal(run('clearTime'),null);assert.equal(run('elapsed'),0);assert.equal(run('stageCues.filter(t=>t==="start").length'),2);
assert(run('chipStageWave().length>CHIP_RATE&&chipStageWave().every(Number.isFinite)'));
console.log('Mobility upgrades, direct turns, wall stops, corner assistance, sector timing, and original stage cue passed.');
// The inline leaderboard follows gameplay, allows other sectors to be browsed,
// and refreshes from the same API without opening a dialog or pausing play.
const markup=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
assert(markup.includes('<section id="recordPanel"')&&markup.indexOf('id="recordPanel"')>markup.indexOf('<aside id="gameSidebar">')&&markup.indexOf('id="recordPanel"')<markup.indexOf('</aside>'));
assert(!markup.includes('id="recordDialog"'));
for(const file of ['sectors','game','look','music','records','ui','online'])assert(markup.includes('src="'+file+'.js'));
const recordNodes={},calls=[];
function recordNode(id){return recordNodes[id]??={id,value:'',textContent:'',children:[],classList:{add(){}},addEventListener(){},replaceChildren(){this.children=[]},appendChild(n){this.children.push(n)},focus(){},setAttribute(){}}}
const ui={location:{hostname:'example.invalid'},localStorage:{getItem(){return 'Test Tank'},setItem(){}},$:recordNode,network:null,mode:1,stage:1,state:'playing',clearTime:null,document:{hidden:false,createElement:()=>recordNode(Math.random())},formatClearTime:n=>String(n),updateHUD(){},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),setTimeout(fn){fn()},clearTimeout(){},setInterval(){},fetch:async(url,opts)=>{const body=JSON.parse(opts.body);calls.push({url,body});return {ok:true,json:async()=>url.endsWith('submit')?{personalBest:true}:{records:[{display_name:'Test Tank',clear_ms:32200,score:1050}]}}}};
vm.createContext(ui);vm.runInContext(await readFile(new URL('../public/records.js',import.meta.url),'utf8'),ui);
await new Promise(r=>setImmediate(r));
const shown=()=>vm.runInContext('recordKey(selectedRecords())',ui);assert.equal(shown(),'solo:1:rebalanced');assert.equal(recordNodes.recordRows.children.length,1);
recordNodes.recordCoop.onclick();vm.runInContext('syncRecordsToGame()',ui);assert.equal(shown(),'coop:1:rebalanced');
vm.runInContext('stage=2;network={role:"host"};mode=2;syncRecordsToGame()',ui);await new Promise(r=>setImmediate(r));assert.equal(shown(),'coop:2:rebalanced');
vm.runInContext('mode=1;network=null;stage=1;syncRecordsToGame()',ui);await new Promise(r=>setImmediate(r));await vm.runInContext('submitClear(1,32200,1050)',ui);await new Promise(r=>setImmediate(r));
assert(calls.some(c=>c.url.endsWith('submit')&&c.body.clearMs===32200));assert.equal(recordNodes.recordStatus.textContent,'New best time saved!');assert.equal(ui.state,'playing');
console.log('Inline sidebar leaderboard rendering, auto-selection, solo/co-op switch and post-clear refresh passed.');
// Pressure ramps through sectors, two-player games have proportionate extra enemies,
// and consumable effects still offer useful relief without trivializing the wave.
run('network=null;start(1);');assert.equal(run('waveSize(1,1)'),11);assert.equal(run('waveSize(2,1)'),14);assert.equal(run('waveSize(1,2)'),15);assert.equal(run('activeEnemyLimit(1,1)'),4);assert.equal(run('activeEnemyLimit(1,2)'),6);assert(run('activeEnemyLimit(6,1)>activeEnemyLimit(1,1)&&spawnDelay(6)<spawnDelay(1)&&enemyPace(6)>enemyPace(1)&&enemyFireScale(6)<enemyFireScale(1)'));
run('players[0].shield=0;collect(players[0],{type:"shield",life:1})');assert.equal(run('players[0].shield'),6);
run('collect(players[0],{type:"freeze",life:1});base.hp=2;collect(players[0],{type:"fortify",life:1})');assert.equal(run('freeze'),5.5);assert.equal(run('base.hp'),4);assert.equal(run('fortify'),9);
run('players[0].lives=2;pending=0;enemies=[];update(.016)');assert.equal(run('players[0].lives'),2);
run('setStage(3,true);pending=0;enemies=[];update(.016)');assert.equal(run('players[0].lives'),3);
run('start(1);grid=Array.from({length:R},()=>Array(C).fill(0));pbox=players[0];pbox.x=240;pbox.y=192;pbox.shield=0;testEnemy={x:128,y:192,dir:2,team:"enemy",kind:"basic",cd:0,walk:0,spawn:0,hp:1,tier:1,navWanderEligible:false,navPath:[]};enemies=[testEnemy];shots=[];');
assert.equal(run('enemyTarget(testEnemy,2)?.aim'),1);
run('let oldRandom=Math.random;Math.random=()=>.10;testEnemy.nextPlayerDecision=0;enemyAI(testEnemy,.016);');assert(run('testEnemy.aimDir===1&&testEnemy.dir===1&&shots.length===0'));run('for(let i=0;i<30&&shots.length===0;i++){elapsed+=.016;enemyAI(testEnemy,.016)}');assert(run('shots.some(b=>b.team==="enemy"&&b.vx>0)&&testEnemy.fireHold>0&&testEnemy.dir===1'));run('Math.random=oldRandom');
assert(calls.some(c=>c.url.endsWith('submit')&&c.body.ruleset==='rebalanced'));
console.log('Balanced wave pressure, co-op scaling, extra-life cadence, shorter boosts, and opportunistic fire passed.');
// Shots use the front centerline in every orientation and hold the tank's facing long enough
// for the shot to leave the cannon, rather than snapping sideways on the next frame.
for(let direction=0;direction<4;direction++){
  run(`start(1);grid=Array.from({length:R},()=>Array(C).fill(0));testEnemy={netId:999,x:256,y:256,dir:${direction},team:'enemy',kind:'basic',cd:0,walk:0,spawn:0,hp:1,tier:1,navWanderEligible:false,navPath:[]};enemies=[testEnemy];shots=[];shoot(testEnemy);`);
  assert.equal(run('shots.length'),1);assert(run('shots[0].vx*dirs[testEnemy.dir][0]+shots[0].vy*dirs[testEnemy.dir][1]>0'));
  assert(run('Math.abs((shots[0].x-testEnemy.x)*dirs[testEnemy.dir][1]-(shots[0].y-testEnemy.y)*dirs[testEnemy.dir][0])<.001'));
  run('for(let i=0;i<12;i++){elapsed+=.016;enemyAI(testEnemy,.016)}');
  assert.equal(run('testEnemy.dir'),direction);assert(run('testEnemy.x===256&&testEnemy.y===256&&testEnemy.fireHold>0&&testEnemy.move===0'));
}
// Individual decisions may skip an exposed player, wait, then aim after a later random check.
run('start(1);grid=Array.from({length:R},()=>Array(C).fill(0));pbox=players[0];pbox.x=240;pbox.y=192;pbox.shield=0;testEnemy={netId:123,x:128,y:192,dir:2,team:"enemy",kind:"basic",cd:0,walk:0,spawn:0,hp:1,tier:1,navWanderEligible:false,navPath:[]};enemies=[testEnemy];shots=[];elapsed=0;Math.random=()=>.99;');
assert(!run('maybePlayerShot(testEnemy,2)'));assert(run('testEnemy.nextPlayerDecision>1&&testEnemy.aimDir==null'));
run('Math.random=()=>.05');assert(!run('maybePlayerShot(testEnemy,2)'));run('elapsed=testEnemy.nextPlayerDecision+.01');assert(run('maybePlayerShot(testEnemy,2)'));assert.equal(run('testEnemy.aimDir'),1);
run('pbox.y+=32;for(let i=0;i<30&&testEnemy.aimDir!=null;i++)serviceEnemyFire(testEnemy,.016)');assert.equal(run('shots.length'),0);run('Math.random=oldRandom');
console.log('Front-only cannon direction, recoil-facing lock, randomized targeting and aim cancellation passed.');
// A co-op guest must not interpolate a firing tank sideways away from its cannon.
run('network={role:"host"};start(2);grid=Array.from({length:R},()=>Array(C).fill(0));testEnemy={netId:876,x:120,y:192,dir:2,team:"enemy",kind:"basic",cd:0,walk:0,spawn:0,hp:1,tier:1,navWanderEligible:false,navPath:[]};enemies=[testEnemy];let aimHost={seq:0},aimGuest={started:false,lastSeq:-1};let aimFirst=JSON.parse(JSON.stringify(snapshot(aimHost)));network={role:"guest"};receiveSnapshot(aimGuest,aimFirst);network={role:"host"};enemies[0].x=143;enemies[0].dir=1;enemies[0].fireDir=1;enemies[0].fireHold=.24;let aimNext=JSON.parse(JSON.stringify(snapshot(aimHost)));network={role:"guest"};receiveSnapshot(aimGuest,aimNext);');assert(run('enemies[0].x===143&&enemies[0].dir===1&&enemies[0].tx===143&&enemies[0].fireHold>0'));
console.log('Guest firing pose and position are synchronized without side drift.');

// --- Sectors 7-50, medals, belts, gates, barrels, bosses and looks
run('network=null');
assert.equal(run('names.length'),50);assert.equal(run('new Set(names).size'),50);assert.equal(run('THEMES.length'),50);
// Leaderboard times exist for the first sectors: their maps and waves must never change.
const {createHash}=await import('node:crypto');
const firstSix=[1,2,3,4,5,6].map(n=>{run(`start(1);setStage(${n})`);return run('grid.map(r=>r.join("")).join("")')+run(`[waveSize(${n},1),activeEnemyLimit(${n},1),spawnDelay(${n}).toFixed(6),enemyPace(${n}).toFixed(6),enemyFireScale(${n}).toFixed(6)].join()`)}).join('|');
assert.equal(createHash('sha256').update(firstSix).digest('hex'),'c513465ef087fadb299c9df5ae316aed389746d02092e21a774af5f0b7f63953');
const maps=new Set(),floors=new Set();
for(let n=1;n<=50;n++){
  run(`start(1,${n});render()`);maps.add(run('grid.map(r=>r.join("")).join("")'));floors.add(run('JSON.stringify([theme.floor,theme.decor,theme.accent,theme.weather])'));
  assert(run('players.every(p=>passable(p.x,p.y,p)&&passable(p.x,p.y-10,p))'),'start blocked in '+n);assert(run('perimeter.every(([x,y])=>grid[y][x]===1)'));
  assert(run('grid.length===R&&grid.every(r=>r.length===C&&r.every(v=>Number.isInteger(v)&&v>=0&&v<=9))'),'tiles in '+n);
  assert.equal(run('typeof theme.music'),'string');
  const [gold,silver,bronze]=run(`medalTimes(${n})`);assert(gold<silver&&silver<bronze&&gold/1000>run(`BALANCE.firstSpawn+(waveSize(${n},1)-1)*spawnDelay(${n})`));
}
assert.equal(maps.size,50);assert.equal(floors.size,50);
for(let n=7;n<50;n++)assert(run(`waveSize(${n+1},1)>=waveSize(${n},1)&&spawnDelay(${n+1})<spawnDelay(${n})&&enemyPace(${n+1})>enemyPace(${n})`));
const empty='grid=Array.from({length:R},()=>Array(C).fill(0));enemies=[];shots=[];gates=[];barrels=[];';
run('start(1);'+empty+'let bp=players[0];bp.x=160;bp.y=320;for(let y=0;y<R;y++)grid[y][9]=grid[y][10]=6;moveTank(bp,0,100,.1)');const withBelt=320-run('bp.y');run('bp.y=320;moveTank(bp,2,100,.1)');assert(withBelt>17&&run('bp.y')-320<7);
run('bp.move=0;bp.y=320;tickSector(.1)');assert(run('bp.y')<320);
run(empty+'gates=[{x:20,y:10,k:0,shut:false,t:.01}];tickSector(.02)');assert.equal(run('grid[10][20]+grid[11][21]'),4);run('gates[0].t=.01;tickSector(.02)');assert.equal(run('grid[10][20]+grid[11][21]'),0);
run('bp.x=336;bp.y=176;gates[0].t=.01;tickSector(.02)');assert(!run('gates[0].shut'),'a gate must not close on a tank');
run(empty+'bp.x=600;bp.y=500;for(let j=8;j<12;j++)for(let i=8;i<14;i++)grid[j][i]=1;barrels=[{x:8,y:10},{x:11,y:10}];enemies=[{team:"enemy",kind:"heavy",x:176,y:140,dir:2,hp:3,max:3,spawn:0}];updateBullet({x:144,y:200,vx:0,vy:-360,team:"player",owner:bp,tier:1,life:2},.07)');assert.equal(run('barrels.length'),0);assert(run('enemies[0].dead&&grid[10][9]===0'));
run(empty+'let wd={team:"enemy",kind:"warden",x:160,y:160,dir:2,hp:2,max:2,guard:3,spawn:0};enemies=[wd];let up=()=>updateBullet({x:160,y:200,vx:0,vy:-360,team:"player",owner:bp,tier:1,life:2},.08);up()');assert.equal(run('wd.hp'),2);assert.equal(run('wd.guard'),2);run('up();up();up()');assert.equal(run('wd.hp'),1);
run('start(1,10);enemies=[];pending=1;spawnEnemy()');assert(run('enemies[0].kind==="boss"&&enemies[0].hp>=12'));run('drawTank(enemies[0]);enemies[0].spawn=0;enemies[0].cd=0;shots=[];shoot(enemies[0])');assert.equal(run('shots.length'),3);
run('start(1,20);players[0].tier=2;players[0].lives=1;restart()');assert(run('stage===20&&players[0].lives===4&&players[0].tier===4'));
run('start(1,50);pending=0;enemies=[];update(.016);for(let i=0;i<200;i++)update(.016)');assert.equal(run('state'),'over');
key('keydown','r');assert.equal(run('state+stage'),'playing50');run('elapsed=9');key('keydown','Enter');assert(run('elapsed===9&&!keys.size'),'Enter does nothing');
assert(run('cleanLook({hull:99,color:-1,camo:"x"}).hull===0&&cleanLook(null)===null'));
run('for(const k in PARTS)PARTS[k].o.forEach((_,i)=>[1,2,3,4].forEach(tier=>paintTank(ctx,{...PLAIN_LOOKS[0],[k]:i},tier)))');
run('network={role:"host",guestLook:null};start(2,9);receiveInput(network,{dir:1,fire:true,look:{hull:2,color:4}});let beltHost={seq:0},beltSnap=JSON.parse(JSON.stringify(snapshot(beltHost)));');assert.equal(run('beltSnap.players[1].look.color'),4);assert(run('beltSnap.gates.length>0'));
run('let snapGrid=grid.map(r=>r.join("")).join("");network={role:"guest"};grid=[];gates=[];receiveSnapshot({started:false,lastSeq:-1},beltSnap)');assert(run('grid.map(r=>r.join("")).join("")===snapGrid&&gates.length>0&&stage===9'));
assert(run('JSON.stringify(beltSnap).length<90000'),'snapshots must fit the relay');
// The clock and the enemies wait for the first move or shot, also after a restart.
run('network=null;start(1,3);keys.clear();for(let i=0;i<300;i++)waitForMove(.016)');assert(run('!rolling&&elapsed===0&&enemies.length===0&&pending===waveSize(3,1)'));
run('keys.add("w");waitForMove(.016)');assert(run('rolling'));run('keys.clear();restart()');assert(run('!rolling&&stage===3'));
run('network={role:"host",input:{dir:-1,fire:true}};waitForMove(.016)');assert(run('rolling'),'the guest can start the sector too');run('network=null');
run('items=[];pickups.forEach(type=>drawItem({type,x:99,y:99,life:9}))');
for(const file of ['favicon','apple-touch-icon','icon-192','icon-512','maskable','share'])assert((await readFile(new URL('../public/'+file+'.png',import.meta.url))).length>500);
assert.equal(JSON.parse(await readFile(new URL('../public/app.webmanifest',import.meta.url),'utf8')).icons.length,3);
console.log('50 distinct sectors, unchanged first six, medals, belts, gates, barrels, wardens, bosses, restart, looks and co-op sync passed.');
