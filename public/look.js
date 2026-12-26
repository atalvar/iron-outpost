'use strict';
// The garage: how a player's tank looks. Looks never change how it drives or shoots.
const TANK_COLORS=[['Gold','#e1bd64'],['Sky','#77c3d6'],['Moss','#8fae5a'],['Coral','#e8775f'],['Violet','#a68be0'],['Snow','#e8ece8'],['Pink','#f08fb8'],['Mint','#6fd0a8'],['Orange','#f0923e'],['Night','#566078']];
// Shapes first, paint after. `sub` parts are the small colour row under another part.
const PARTS={
  hull:{label:'Hull',o:['Classic','Wedge','Saucer','Racer','Half-track','Crab','Fortress','Delta']},
  turret:{label:'Turret',ink:'tint',o:['Square','Round','Hexagon','Wedge','Long','Star','Twin domes']},
  gun:{label:'Cannon',o:['Classic','Long','Mortar','Twin','Triple','Trumpet','Drill']},
  tracks:{label:'Tracks',o:['Classic','Spikes','Wheels','Wide','Saws','Hover']},
  top:{label:'Extras',o:['None','Flag','Antenna','Radar','Crates','Crown','Duck','Propeller']},
  color:{label:'Colour',o:TANK_COLORS.map(c=>c[0])},
  camo:{label:'Pattern',o:['Plain','Stripes','Pixels','Spots','Tiger','Checks']},
  badge:{label:'Sticker',o:['None','Star','Bolt','Heart','Skull','Paw']},
  tint:{sub:1,label:'Turret colour',o:['Same as hull',...TANK_COLORS.map(c=>c[0])]}
};
const PLAIN_LOOKS=[0,1].map(color=>({...Object.fromEntries(Object.keys(PARTS).map(k=>[k,0])),color}));
// Looks also arrive from the other player online, so every field is checked.
function cleanLook(l){if(!l||typeof l!=='object')return null;const out={};for(const k in PARTS)out[k]=Number.isInteger(l[k])&&l[k]>=0&&l[k]<PARTS[k].o.length?l[k]:0;return out}
let look=PLAIN_LOOKS[0];
try{look=cleanLook(JSON.parse(localStorage.getItem('iron-outpost-look')))||look}catch{}
function shade(hex,k){const n=parseInt(hex.slice(1),16),f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return '#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')}
function poly(c,pts){c.beginPath();for(const[x,y]of pts)c.lineTo(x,y);c.closePath()}
const circle=(n,r,y=0)=>Array.from({length:n},(_,i)=>[Math.sin(i/n*6.2832)*r,y-Math.cos(i/n*6.2832)*r]);
// Each hull: outline, the tracks on its right side [x,y,w,h] (mirrored on the left), and where armour plates sit.
const HULLS=[
 {p:[[-9,-14],[9,-14],[9,14],[-9,14]],t:[[7,-15,7,30]],side:11,front:-15,fw:18},
 {p:[[-2.5,-19],[2.5,-19],[9,-3],[9,14],[-9,14],[-9,-3]],t:[[7,-9,7,24]],side:11,front:-13,fw:12},
 {p:circle(20,14),t:[[8,-15,6,30]],side:12.5,front:-14.5,fw:14},
 {p:[[-3,-18],[3,-18],[5,-6],[5,8],[13,11],[13,16],[-13,16],[-13,11],[-5,8],[-5,-6]],t:[[9,-13,5,20]],side:8,front:-14,fw:16,axle:[-9,2]},
 {p:[[-6,-16],[6,-16],[7,-3],[11,1],[11,15],[-11,15],[-11,1],[-7,-3]],t:[[8,-15,5,9],[9,-1,6,16]],side:12,front:-16.5,fw:14},
 {p:[[0,-14],[9,-6],[9,6],[0,14],[-9,6],[-9,-6]],t:[[7,-16,7,12],[7,4,7,12]],side:10,front:-13,fw:10,axle:[-10,10]},
 {p:[[-14,-16],[-7,-16],[-7,-12],[7,-12],[7,-16],[14,-16],[14,16],[7,16],[7,13],[-7,13],[-7,16],[-14,16]],t:[[11,-13,5,26]],side:14,front:-12.5,fw:13},
 {p:[[0,-18],[5,-8],[15,13],[9,15],[4,11],[-4,11],[-9,15],[-15,13],[-5,-8]],t:[[6,-10,5,24]],side:9,front:-10,fw:12}
];
const TURRETS=[
 [[-7,-7],[7,-7],[7,6],[-7,6]],circle(18,7.8,-1),[[-4,-8],[4,-8],[8,-1],[4,6],[-4,6],[-8,-1]],[[-2.5,-11],[2.5,-11],[8,5],[0,9],[-8,5]],
 [[-5,-9],[5,-9],[6,4],[5,13],[-5,13],[-6,4]],circle(10,1).map(([x,y],i)=>[x*(i%2?5.2:10),y*(i%2?5.2:10)-1]),null
];
// Paints a tank pointing up around 0,0. It is about 30 units wide.
function paintTank(c,l,tier=1,walk=0,recoil=0,dir=0){
  const main=TANK_COLORS[l.color][1],dark=shade(main,-.52),mid=shade(main,-.24),light=shade(main,.45),box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  const tmain=l.tint?TANK_COLORS[l.tint-1][1]:mid,tdark=l.tint?shade(tmain,-.52):dark,tlight=l.tint?shade(tmain,.45):light,trim=tier>=4?'#ffd86b':light,disc=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  const H=HULLS[l.hull]||HULLS[0];c.lineJoin='round';
  for(const y of H.axle||[])box(-10,y-1.5,20,3,'#3b4347');
  // tracks
  const roll=((Math.floor(walk/2)%5)+5)%5,ink='#23282a',link='#6d7672';
  for(const[tx,ty,tw,th]of H.t)for(const s of[-1,1]){let x=s<0?-tx-tw:tx,w=tw;
    if(l.tracks===5){c.fillStyle='#38f2ff50';poly(c,[[x-2,ty-1],[x+w+2,ty-1],[x+w+2,ty+th+1],[x-2,ty+th+1]]);c.fill();box(x,ty+1,w,th-2,'#1c3a48');for(let y=ty+3+roll*.6;y<ty+th-2;y+=5)box(x+1,y,w-2,2,'#7ff8ff');continue}
    if(l.tracks===2){const n=Math.max(1,Math.round(th/10)),r=Math.min(5.2,th/n/2);for(let i=0;i<n;i++){const cx=x+w/2+s,cy=ty+(i+.5)*th/n;disc(cx,cy,r,'#15191a');disc(cx,cy,r*.5,'#c3cbc5');c.save();c.translate(cx,cy);c.rotate(walk*.12);box(-r*.9,-.6,r*1.8,1.2,'#59615d');c.restore()}continue}
    if(l.tracks===4){const n=Math.max(1,Math.round(th/11)),r=Math.min(6.4,th/n/2+.9);for(let i=0;i<n;i++){c.save();c.translate(x+w/2+s*1.5,ty+(i+.5)*th/n);c.rotate(walk*.12);c.fillStyle='#d3dade';c.beginPath();for(let k=0;k<16;k++){const q=k%2?r*.68:r;c.lineTo(Math.sin(k*.3927)*q,Math.cos(k*.3927)*q)}c.fill();disc(0,0,r*.34,'#4b5357');c.restore()}continue}
    if(l.tracks===3){w=tw+4;if(s<0)x-=4;box(x,ty-1,w,th+2,'#15191a')}
    box(x,ty,w,th,ink);for(let y=ty+1+roll;y<ty+th-1;y+=5){box(x+1,y,w-2,l.tracks===3?3:2,link);if(l.tracks===1){c.fillStyle='#e6ece7';const o=s<0?x:x+w;poly(c,[[o,y-1.4],[o+s*4.5,y+1],[o,y+3.4]]);c.fill()}}
  }
  // body
  poly(c,H.p);c.fillStyle=main;c.fill();
  c.save();poly(c,H.p);c.clip();
  c.fillStyle=mid;c.strokeStyle=mid;
  if(l.camo===1)for(let y=-19;y<18;y+=7)c.fillRect(-16,y,32,3);
  if(l.camo===2)for(let y=-20,i=0;y<16;y+=4)for(let x=-16;x<16;x+=4)if((i++*7)%5<2)c.fillRect(x,y,4,4);
  if(l.camo===3)for(const[x,y,r]of[[-6,-10,3],[5,-12,2.4],[7,-3,2.6],[-8,0,2.6],[-5,10,3.2],[6,9,2.8],[-12,8,2.4],[12,3,2.4]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  if(l.camo===4){c.lineWidth=2.4;for(let y=-13;y<16;y+=5){c.beginPath();c.moveTo(-14,y-1);c.lineTo(-3,y+3);c.moveTo(14,y+1);c.lineTo(3,y+5);c.stroke()}}
  if(l.camo===5)for(let y=-20,j=0;y<16;y+=5,j++)for(let x=-15+(j%2)*5;x<15;x+=10)c.fillRect(x,y,5,5);
  box(-16,-19,32,6,light+'90');box(-16,11,32,6,dark);
  c.restore();poly(c,H.p);c.lineWidth=1.4;c.strokeStyle=dark;c.stroke();
  // Better cannons add armour: side plates, then a front plate, then gold trim and rear lights.
  if(tier>=2)for(const s of[-1,1]){box(s*H.side-2.5,-8,5,17,dark);box(s*H.side-1.5,-7,3,15,trim)}
  if(tier>=3){box(-H.fw/2,H.front,H.fw,4,dark);box(-H.fw/2+1,H.front+.7,H.fw-2,2.4,trim)}
  if(tier>=4)for(const x of[-5,0,5])box(x-1.5,10,3,5,'#ff9a3c');
  // cannon: every better cannon is wider and longer, whatever its shape
  const w=[4,5,6.5,8][tier-1],len=[23,25,26,29][tier-1];
  const barrel=(x,w,len)=>{box(x-w/2,-len+recoil,w,len-4,tdark);box(x-w/2+1,-len+1+recoil,Math.max(1.1,w*.35),len-6,tlight);if(tier>=3)box(x-w/2-1.2,-len+recoil,w+2.4,4,tier>=4?'#ffd86b':tlight)};
  const cone=(a,b,y0,y1,f)=>{c.fillStyle=f;poly(c,[[-a,y0+recoil],[a,y0+recoil],[b,y1+recoil],[-b,y1+recoil]]);c.fill()};
  if(l.gun===0)barrel(0,w,len);
  if(l.gun===1){barrel(0,w*.7,len+5);box(-w*.6,-len-5+recoil,w*1.2,2.6,trim);box(-w*.6,-len+recoil,w*1.2,2,tdark)}
  if(l.gun===2){const r=w*.62+3;box(-r,-len+6+recoil,r*2,len-8,tdark);box(-r+1.4,-len+8+recoil,2.4,len-12,tlight);box(-r-1.2,-len+4+recoil,r*2+2.4,4.4,tier>=3?trim:tlight);box(-r+2,-len+4+recoil,r*2-4,2.2,'#15191a')}
  if(l.gun===3)for(const x of[-1,1])barrel(x*(w*.35+2.6),w*.7,len);
  if(l.gun===4){for(const x of[-1,1])barrel(x*(w*.3+4.4),w*.6,len-5);barrel(0,w*.65,len+1)}
  if(l.gun===5){box(-w*.35,-len+5+recoil,w*.7,len-8,tdark);box(-w*.35+.8,-len+5+recoil,1.2,len-8,tlight);cone(w*.75+3,w*.35,-len-1,-len+9,tier>=4?'#ffd86b':tlight);cone(w*.75+1.4,w*.3,-len-1,-len+3,'#15191a')}
  if(l.gun===6){cone(.6,w*.7+2.2,-len-3,-8,tier>=4?'#ffd86b':'#c9d2d6');c.lineWidth=1.5;c.strokeStyle='#5b666c';const s=walk*.4%4;for(let y=-len+2+(s<0?s+4:s);y<-8;y+=4){const h=(y+len+3)/(len-5)*(w*.7+2);c.beginPath();c.moveTo(-h,y+1.2+recoil);c.lineTo(h,y-1.2+recoil);c.stroke()}}
  // turret
  c.fillStyle=tmain;c.lineWidth=1.4;c.strokeStyle=tdark;
  if(TURRETS[l.turret]){poly(c,TURRETS[l.turret]);c.fill();c.stroke()}else for(const s of[-1,1]){c.beginPath();c.arc(s*5,0,5.6,0,7);c.fill();c.stroke();disc(s*5-1,-1.4,1.8,tlight);c.fillStyle=tmain}
  c.save();c.translate(0,-1);c.rotate(-dir*Math.PI/2);if(l.badge||l.turret!==6)paintBadge(c,l.badge,tlight,tdark);c.restore();
  if(l.top===4){for(const[x,y,q,f]of[[-7,9,6,'#b98545'],[0,10,6.5,'#8e9b52'],[7.5,9,5,'#c9a05c']]){box(x-q/2-.8,y-q/2-.8,q+1.6,q+1.6,'#3a2c1a');box(x-q/2,y-q/2,q,q,f);box(x-q/2,y-.6,q,1.2,'#3a2c1a90')}}
  else{c.save();c.translate(5.5,8);c.rotate(-dir*Math.PI/2);paintTopper(c,l.top,walk);c.restore()}
}
function paintBadge(c,n,light,dark){
  c.fillStyle='#fff6d8';
  if(n===0){c.fillStyle=light;c.fillRect(-3,-3,6,6);c.fillStyle=dark;c.fillRect(-1.5,-1.5,3,3)}
  if(n===1){c.beginPath();for(let k=0;k<10;k++){const r=k%2?2.4:5.6;c.lineTo(Math.sin(k*.628)*r,-Math.cos(k*.628)*r)}c.fill()}
  if(n===2){c.fillStyle='#ffe14d';poly(c,[[1.5,-6],[-4,1],[-.6,1],[-1.5,6],[4,-1.4],[.8,-1.4]]);c.fill()}
  if(n===3){c.fillStyle='#ff4d6d';c.beginPath();c.moveTo(0,5);c.bezierCurveTo(-8,-1,-4,-6.5,0,-2.6);c.bezierCurveTo(4,-6.5,8,-1,0,5);c.fill()}
  if(n===4){c.beginPath();c.arc(0,-1,4.6,0,7);c.fill();c.fillRect(-2.6,2,5.2,3.6);c.fillStyle='#20242a';for(const x of[-1.9,1.9]){c.beginPath();c.arc(x,-1,1.3,0,7);c.fill()}c.fillRect(-.3,3,.7,2.6)}
  if(n===5){c.beginPath();c.ellipse(0,2,3.2,2.6,0,0,7);c.fill();for(const[x,y]of[[-4,-1],[-1.5,-3.6],[1.5,-3.6],[4,-1]]){c.beginPath();c.arc(x,y,1.35,0,7);c.fill()}}
}
function paintTopper(c,n,walk){
  const sway=Math.sin(walk*.12)*1.2,line=(w,f,...p)=>{c.lineWidth=w;c.strokeStyle=f;c.beginPath();for(const[x,y]of p)c.lineTo(x,y);c.stroke()};
  if(n===1){line(1.4,'#f2f2ea',[0,0],[0,-17]);c.fillStyle='#ff5148';poly(c,[[0,-17],[12,-13+sway],[0,-8]]);c.fill()}
  if(n===2){line(1.2,'#20262a',[0,0],[3+sway,-10],[7+sway*2,-19]);c.fillStyle='#ff4438';c.beginPath();c.arc(7+sway*2,-19,2.4,0,7);c.fill();c.fillStyle='#20262a';c.fillRect(-2.5,-2,5,4)}
  if(n===3){c.save();c.rotate(walk*.05);c.fillStyle='#e8eef2';c.beginPath();c.arc(0,0,7.5,.15,2.99);c.fill();c.strokeStyle='#49545c';c.lineWidth=1.2;c.stroke();line(1.6,'#49545c',[0,0],[0,8]);c.fillStyle='#ff4438';c.fillRect(-1.5,-1.5,3,3);c.restore()}
  if(n===5){c.fillStyle='#ffd23e';poly(c,[[-8,4],[-8,-6],[-4,-1],[0,-9],[4,-1],[8,-6],[8,4]]);c.fill();c.strokeStyle='#8a5a10';c.lineWidth=1;c.stroke();c.fillStyle='#e8385a';c.fillRect(-1.4,-1,2.8,2.8)}
  if(n===6){c.fillStyle='#ffdf3e';c.strokeStyle='#8a6410';c.lineWidth=.8;c.beginPath();c.ellipse(-1,2,7,4.8,0,0,7);c.fill();c.stroke();c.beginPath();c.arc(3,-4,4,0,7);c.fill();c.stroke();c.fillStyle='#ff8a2a';poly(c,[[6.4,-5],[11,-3.4],[6.4,-2]]);c.fill();c.fillStyle='#222';c.fillRect(3.8,-5.6,1.7,1.7)}
  if(n===7){c.save();c.rotate(walk*.22);for(const f of['#ff5148','#ffd23e']){c.fillStyle=f;c.beginPath();c.ellipse(5.5,0,5.5,2.1,0,0,7);c.fill();c.rotate(Math.PI)}c.fillStyle='#2b3236';c.beginPath();c.arc(0,0,2.2,0,7);c.fill();c.restore()}
}
