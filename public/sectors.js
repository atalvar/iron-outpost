'use strict';
// Sectors 1-6 are the original maps and must not change: people hold leaderboard times on them.
// Sectors 7-50 are described here. Each row is one sector:
// name | place | floor h,s,l | wall h,s,l | water h,l | plants h | accent | floor art | weather | layout | extras | music
// Extras: x = explosive barrels, b = boost belts, g = sliding gates.
const SECTOR_COUNT=50;
const SECTOR_ROWS=`Powder Yard|Ammunition depot|32,18,25|18,45,46|200,38|80|#f0a848|plates,cracks||0|x|march
Conveyor Works|Factory floor|210,14,25|34,38,50|195,42|140|#ffd35c|plates,rails||1|b|factory
Floodgate|River dam|188,26,24|28,22,52|196,48|110|#8be0ea|ripples,plates|rain|4|g|harbour
The Warlord|Desert fortress|24,32,28|8,42,44|30,40|64|#ff8a5c|checker,glow|ember|7|x|boss
Orchard Road|Blossom orchard|104,30,31|338,26,56|196,50|336|#ffc4dc|moss,flowers|petal|2|b|forest
Salt Flats|White salt lake|196,14,62|22,34,46|184,46|150|#ffffff|hex,cracks||3|x|desert
Mudwater|Mangrove swamp|74,30,20|38,30,44|96,34|92|#c8e070|puddles,moss|spore|5|g|swamp
Copper Canyon|Dry river bed|18,52,34|28,58,54|176,40|58|#ffc27a|dunes,cracks|sand|8|xb|desert
Rainy Harbour|Harbour docks|216,26,23|14,34,48|208,42|160|#9cc9ff|planks,puddles|rain|4|bg|harbour
Autumn Front|Autumn woods|30,40,27|42,24,50|204,44|22|#ff9d42|leaves,moss|leaf|9|x|forest
Switchyard|Railway yard|222,8,28|2,40,45|200,36|96|#e9d9a0|rails,plates||10|bg|factory
Black Ice|Frozen lake at night|218,42,19|206,24,52|206,54|190|#bfe9ff|shards,ripples|snow|6|x|frost
Bamboo Gate|Bamboo garden|88,26,28|46,40,54|170,44|96|#e4f08a|planks,leaves|petal|1|g|temple
Iron Duke|Castle courtyard|228,12,27|222,12,52|212,40|116|#d9c98a|checker,runes||7|xg|boss
Sunken Temple|Jungle temple|154,34,20|50,28,48|172,46|128|#ffd76a|runes,moss|spore|11|xb|temple
Toxic Drain|Chemical plant|78,20,19|286,20,46|84,50|70|#b8ff4a|plates,puddles,glow|spore|0|xbg|factory
Sandstorm Pass|Desert in a storm|38,46,38|20,44,42|34,44|52|#ffe2a0|dunes,ripples|sand|8|b|desert
Midnight Mall|Neon street|252,30,16|316,34,46|188,52|170|#ff5cc8|roads,circuits,glow|rain|10|g|neon
Lavender Rise|Lavender fields|270,24,34|36,34,56|206,50|268|#d8b4ff|ripples,flowers|petal|2|xb|dream
Glacier Heart|Blue glacier|200,48,38|216,30,64|196,62|184|#e6fbff|shards,cracks,glow|snow|6|bg|frost
Mushroom Hollow|Mushroom cave|310,24,19|14,48,52|280,42|330|#ff9ad0|moss,craters,glow|spore|5|xg|dream
Thunder Ridge|Stormy ridge|224,24,18|34,18,48|218,40|146|#fff2a0|cracks,puddles|storm|3|xb|march
Glass Desert|Melted glass desert|168,26,34|350,30,50|162,56|42|#a8ffe4|hex,dunes,glow|sand|9|bg|desert
Old Ironside|Shipwreck bay|182,36,25|22,42,42|190,48|134|#ffcf7a|planks,ripples|rain|7|xbg|boss
Red Planet|Plains of Mars|10,56,29|24,30,54|16,34|34|#ffb28a|craters,dunes|sand|3|b|space
Crystal Mine|Deep underground|262,34,17|236,26,54|278,56|186|#8ef6ff|shards,rails,glow||0|xg|dream
Coral Deep|Bottom of the sea|196,58,20|352,48,60|188,38|326|#7dfff0|ripples,flowers,glow|bubble|11|xb|harbour
Firefly Marsh|Marsh at dusk|142,36,14|60,20,42|166,38|110|#f4ff7a|moss,puddles,glow|firefly|5|bg|swamp
Obsidian Field|Black glass field|280,10,12|8,56,44|14,52|20|#ff7038|hex,veins|ember|6|xbg|lava
Aurora Station|Polar station|212,36,17|188,22,56|170,54|164|#7affc4|plates,shards|aurora|1|xg|frost
Clockwork Core|Giant clockwork|40,42,22|32,54,54|44,46|52|#ffdf80|gears,plates||2|xb|factory
Acid Rain|Dead forest|64,28,16|96,14,46|72,54|58|#dcff50|cracks,puddles|acid|8|bg|swamp
Moonbase|Moon base|230,6,42|216,16,62|210,40|196|#ffffff|craters,plates|star|10|xbg|space
General Frost|Ice citadel|208,40,24|198,34,64|200,60|206|#c9f4ff|checker,shards,glow|snow|7|xbg|boss
Neon Grid|Inside the machine|236,60,9|178,60,44|300,50|150|#28f0ff|circuits,grid||11|xb|neon
Ember Falls|River of fire|14,46,15|26,30,46|18,54|32|#ff9030|veins,cracks,glow|ember|4|bg|lava
Ghost Town|Abandoned streets|172,8,25|30,10,48|180,34|90|#d6fff0|roads,planks|fog|9|xg|swamp
Solar Array|Solar farm in orbit|220,54,16|42,46,54|206,50|168|#ffe169|grid,stars|star|2|xbg|space
Gravity Well|Edge of a black hole|268,46,11|250,30,56|288,48|306|#c07aff|swirl,stars|star|6|xb|dream
Dragon Spine|Dragon ridge|348,44,17|38,48,50|12,52|352|#ffb03a|scales,veins|ember|8|xbg|lava
Comet Field|Shower of comets|206,54,12|28,20,56|190,60|180|#8fd8ff|craters,stars,glow|comet|3|xg|space
Reactor Nine|Broken reactor|100,24,12|50,52,50|112,58|88|#7dff5a|gears,hex,glow|spore|0|xbg|neon
Edge of Nothing|Edge of space|244,50,8|330,40,54|258,54|290|#ff86e0|swirl,shards,stars|comet|5|xbg|dream
The Last Outpost|Heart of the galaxy|286,48,12|44,60,56|200,56|46|#ffd84a|swirl,runes,stars,glow|aurora|7|xbg|boss`.split('\n').map(r=>r.split('|'));
function hslHex(h,s,l){s=Math.max(0,Math.min(100,s))/100;l=Math.max(0,Math.min(100,l))/100;const f=n=>{const k=(n+((h%360)+360)%360/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)}
function makeTheme(row,i){
  const n=s=>s.split(',').map(Number),[h,s,l]=n(row[2]),[bh,bs,bl]=n(row[3]),[wh,wl]=n(row[4]),fh=+row[5];
  return {name:row[1],kind:'s'+(i+7),bright:l>44,accent:row[6],decor:row[7].split(','),weather:row[8],music:row[11],
    floor:[hslHex(h,s,l+5),hslHex(h+12,s,l-5)],grid:hslHex(h,s,l-12)+'40',noise:[hslHex(h,s,l+26)+'1c',hslHex(h,s,l-18)+'30'],
    brick:[hslHex(bh,bs,bl-17),hslHex(bh,bs,bl),hslHex(bh,bs,bl+13),hslHex(bh,bs,bl-29)],
    steel:[hslHex(h+20,16,38),hslHex(h+20,16,60),hslHex(h+20,22,80),hslHex(h+20,18,22)],
    water:[hslHex(wh,62,wl-22),hslHex(wh,62,wl),hslHex(wh,72,wl+24)],
    ice:[hslHex(h+10,24,58),hslHex(h+10,30,72),hslHex(h+10,40,90)],
    foliage:[hslHex(fh,38,20),hslHex(fh,40,33),hslHex(fh,44,46),hslHex(fh,52,68)]};
}
// Layouts for sectors 7-50. `block(x,y,w,h,tile)` ignores the outer edge of the map.
const LAYOUTS=[
 (b,r)=>{for(let y=5;y<29;y+=8)for(let x=3;x<48;x+=12){b(x,y,9,1,1);b(x,y+5,9,1,1);b(x,y,1,6,1);b(x+8,y,1,6,1);b(x+3+(r()*2|0),y+2,2,2,r()<.4?2:1)}},                       // rooms
 (b,r)=>{for(let y=5,i=0;y<30;y+=4,i++)for(let x=2+(i%2)*5;x<49;x+=10)b(x,y,7,2,r()<.13?2:1)},                                                                         // long shelves
 (b,r)=>{for(let k=-30;k<52;k+=9)for(let y=4;y<30;y++)b(k+y,y,4,1,(y%9)===4?2:1)},                                                                                      // slanting rows
 (b,r)=>{for(let y=5;y<30;y+=5)for(let x=3+(y%2)*2;x<49;x+=6)b(x+(r()*2|0),y,3,3,r()<.2?2:1)},                                                                          // pillars
 (b,r)=>{for(const y of[8,17,26]){b(1,y,50,3,3);for(let x=5+(r()*4|0);x<48;x+=11)for(let j=0;j<3;j++)b(x,y+j,4,1,0)}for(const y of[5,12,21])for(let x=3;x<48;x+=8)b(x,y,5,3,r()<.12?2:1)}, // rivers and bridges
 (b,r)=>{for(let y=4;y<29;y+=5)for(let x=2;x<49;x+=5)r()<.5?b(x,y,5,2,1):b(x,y,2,5,1)},                                                                                 // maze
 (b,r)=>{for(let y=4,i=0;y<29;y+=5,i++)for(let x=2+(i%2)*5;x<49;x+=10){b(x,y,5,5,1);b(x+1,y+1,3,3,r()<.35?5:r()<.5?3:1)}},                                               // islands
 (b,r)=>{for(const[x,y,w,h]of[[6,5,40,25],[13,10,26,15]]){b(x,y,w,2,1);b(x,y+h-2,w,2,1);b(x,y,2,h,1);b(x+w-2,y,2,h,1);for(const i of[x,x+w-2])for(const j of[y,y+h-2])b(i,j,2,2,2)}b(23,15,6,5,2);b(24,16,4,3,1)}, // fortress
 (b,r)=>{for(let k=0;k<4;k++)for(let x=1;x<51;x++)b(x,5+k*7+Math.abs((x+k*5)%14-7),1,3,(x%13)===0?2:1)},                                                                // zigzag
 (b,r)=>{for(let i=0;i<34;i++){const x=2+r()*46|0,y=4+r()*25|0,w=2+r()*5|0,h=2+r()*4|0;b(x,y,w,h,r()<.12?2:1);b(x+1,y-1,Math.max(1,w-2),h+2,1)}},                         // rubble
 (b,r)=>{for(let x=3,i=0;x<49;x+=5,i++){b(x,4,2,26,1);for(let k=0;k<3;k++)b(x,5+(i%2)*4+k*8,2,3,k===1?2:0)}},                                                             // tall walls
 (b,r)=>{for(let y=4;y<30;y++)for(let x=1;x<51;x++){const d=Math.abs(x-25.5)*.62+Math.abs(y-17);if(d%6<2.4)b(x,y,1,1,(d|0)%12===6&&x%4===0?2:1)}}                         // diamonds
];
// Fills `grid` for sectors 7+, and returns the sector's barrels and gates.
function buildSector(level,t){
  const row=SECTOR_ROWS[(level-7)%SECTOR_ROWS.length],{block,rand,grid,C,R}=t,extras=row[10],int=n=>Math.floor(rand()*n);
  LAYOUTS[+row[9]](block,rand);
  if(int(2)){for(const g of grid)g.reverse()}
  for(let i=0;i<3;i++){block(3+int(42),6+int(20),5,3,3);block(3+int(42),6+int(20),4,3,4);block(3+int(42),6+int(20),5,3,5)}
  for(let y=0;y<4;y++)grid[y].fill(0);for(let y=31;y<R;y++)grid[y].fill(0);
  // Tank-wide roads that always connect the top of the map with the core.
  const off=int(4),lanes=[2+off,14+int(5),32+int(4),45+int(4)],cross=[9+int(4),20+int(5)];
  for(const x of lanes)for(let y=4;y<31;y++)for(let i=x;i<x+2;i++)if([1,2,3].includes(grid[y][i]))grid[y][i]=0;
  for(const y of cross)for(let j=y;j<y+2;j++)for(let x=2;x<C-2;x++)if([1,2,3].includes(grid[j][x]))grid[j][x]=0;
  block(5,33,7,3,1);block(39,33,7,3,1);block(13,32,3,3,4);block(35,32,3,3,3);block(3,29,8,2,1);block(16,29,6,1,1);block(31,29,6,1,1);block(42,29,7,2,1);
  for(const x of lanes)for(let y=29;y<31;y++)for(let i=x;i<x+2;i++)grid[y][i]=0;
  block(17,33,3,2,5);
  // Brick walls right across the map: attackers must shoot their way through.
  for(const y of [cross[0]+3,cross[1]+3,29])for(let x=1;x<C-1;x++)for(let j=y;j<y+(y===29?1:2);j++)if(!grid[j][x])grid[j][x]=1;
  const gates=[],barrels=[];
  if(extras.includes('b'))for(const [n,x] of lanes.entries()){ // 6 up, 7 right, 8 down, 9 left
    const y=5+int(3)+(n%2)*9,dir=n%3===1?6:8;for(let j=y;j<y+8;j++)for(let i=x;i<x+2;i++)if(!grid[j][i])grid[j][i]=dir;
    if(n<2){const cy=cross[n];for(let i=20+n*4;i<30+n*4;i++)for(let j=cy;j<cy+2;j++)if(!grid[j][i])grid[j][i]=n?7:9}
  }
  if(extras.includes('g'))for(const [n,x] of lanes.entries()){const y=(n%2?cross[1]:cross[0])+3;if(y<29){for(let j=y;j<y+2;j++)for(let i=x;i<x+2;i++)grid[j][i]=0;gates.push({x,y,k:0,shut:false,t:2+n*1.4})}}
  if(extras.includes('x')){let want=5+Math.min(5,Math.floor(level/9));
    for(let tries=0;tries<900&&barrels.length<want;tries++){const x=2+int(47),y=5+int(23);
      if([0,1].every(j=>[0,1].every(i=>grid[y+j][x+i]===1))&&barrels.every(b=>Math.hypot(b.x-x,b.y-y)>5))barrels.push({x,y})}
  }
  return {gates,barrels};
}
// Floor pictures, painted once per sector. c = 2D context, r = random, t = theme.
const FLOOR_ART={
 plates(c,r,t){c.lineWidth=1;for(let y=0;y<608;y+=64)for(let x=0;x<832;x+=64){c.fillStyle=r()<.5?t.noise[0]:t.noise[1];c.fillRect(x+2,y+2,60,60);c.strokeStyle=t.floor[1];c.strokeRect(x+2,y+2,60,60);c.fillStyle=t.accent+'38';for(const[a,b]of[[6,6],[56,6],[6,56],[56,56]])c.fillRect(x+a,y+b,3,3)}},
 cracks(c,r,t){c.strokeStyle=t.floor[1];c.lineWidth=2;for(let i=0;i<90;i++){let x=r()*832,y=r()*608,a=r()*7;c.beginPath();c.moveTo(x,y);for(let k=0;k<5;k++){a+=r()-.5;x+=Math.cos(a)*14;y+=Math.sin(a)*14;c.lineTo(x,y)}c.stroke()}},
 rails(c,r,t){for(const y of[70,190,330,470,560]){c.fillStyle=t.noise[1];for(let x=0;x<832;x+=16)c.fillRect(x,y,7,26);c.fillStyle=t.accent+'48';c.fillRect(0,y+4,832,2);c.fillRect(0,y+20,832,2)}},
 ripples(c,r,t){c.strokeStyle=t.accent+'26';c.lineWidth=2;for(let y=8;y<608;y+=15){c.beginPath();for(let x=0;x<=832;x+=16)c.lineTo(x,y+Math.sin(x*.022+y*.4)*6);c.stroke()}},
 checker(c,r,t){for(let y=0;y<19;y++)for(let x=0;x<26;x++)if((x+y)%2){c.fillStyle=t.noise[0];c.fillRect(x*32,y*32,32,32)}},
 glow(c,r,t){for(let i=0;i<9;i++){const x=r()*832,y=r()*608,R=70+r()*110,g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,t.accent+'30');g.addColorStop(1,t.accent+'00');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)}},
 moss(c,r,t){for(let i=0;i<260;i++){c.fillStyle=t.foliage[i%3]+'30';c.beginPath();c.arc(r()*832,r()*608,4+r()*15,0,7);c.fill()}},
 flowers(c,r,t){for(let i=0;i<330;i++){const x=r()*832,y=r()*608;c.fillStyle=i%3?t.accent+'70':t.foliage[3]+'70';for(let k=0;k<5;k++){c.beginPath();c.arc(x+Math.cos(k*1.257)*2.4,y+Math.sin(k*1.257)*2.4,1.7,0,7);c.fill()}}},
 hex(c,r,t){c.strokeStyle=t.noise[1];c.lineWidth=2;for(let j=0;j<17;j++)for(let i=0;i<18;i++){const x=i*49+(j%2)*24.5,y=j*42;c.beginPath();for(let k=0;k<7;k++)c.lineTo(x+Math.sin(k*1.047)*28,y+Math.cos(k*1.047)*28);c.stroke();if(r()<.16){c.fillStyle=t.accent+'16';c.fill()}}},
 dunes(c,r,t){c.lineWidth=2;for(let i=0;i<190;i++){const x=r()*832,y=r()*608;c.strokeStyle=i%2?t.accent+'34':t.noise[1];c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+22,y-9,x+50+r()*30,y+2);c.stroke()}},
 puddles(c,r,t){for(let i=0;i<34;i++){const x=r()*832,y=r()*608,w=14+r()*30;c.fillStyle=t.water[0]+'70';c.beginPath();c.ellipse(x,y,w,w*.45,0,0,7);c.fill();c.strokeStyle=t.water[2]+'40';c.lineWidth=1;c.beginPath();c.ellipse(x,y-1,w*.7,w*.28,0,3.4,5.6);c.stroke()}},
 planks(c,r,t){for(let y=0;y<608;y+=19){c.fillStyle=r()<.5?t.noise[0]:t.noise[1];c.fillRect(0,y,832,18);c.fillStyle=t.floor[1];for(let x=r()*140;x<832;x+=110+r()*60)c.fillRect(x,y,2,18)}},
 leaves(c,r,t){for(let i=0;i<420;i++){c.save();c.translate(r()*832,r()*608);c.rotate(r()*7);c.fillStyle=(i%2?t.accent:t.foliage[2])+'60';c.beginPath();c.ellipse(0,0,5,2.2,0,0,7);c.fill();c.restore()}},
 shards(c,r,t){for(let i=0;i<120;i++){const x=r()*832,y=r()*608,a=r()*7,s=8+r()*26;c.fillStyle=t.accent+(i%3?'14':'2c');c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s);c.lineTo(x+Math.cos(a+.6)*s*.7,y+Math.sin(a+.6)*s*.7);c.fill()}},
 runes(c,r,t){c.strokeStyle=t.accent+'40';for(const[x,y,R]of[[416,300,150],[130,150,62],[702,150,62],[130,450,62],[702,450,62]]){c.lineWidth=3;c.beginPath();c.arc(x,y,R,0,7);c.stroke();c.lineWidth=1.5;c.beginPath();c.arc(x,y,R*.78,0,7);c.stroke();for(let k=0;k<8;k++){const a=k*.785;c.strokeRect(x+Math.cos(a)*R*.89-4,y+Math.sin(a)*R*.89-4,8,8);c.beginPath();c.moveTo(x+Math.cos(a)*R*.78,y+Math.sin(a)*R*.78);c.lineTo(x+Math.cos(a+2.36)*R*.78,y+Math.sin(a+2.36)*R*.78);c.stroke()}}},
 roads(c,r,t){c.fillStyle='#0004';for(const x of[96,272,496,736])c.fillRect(x,0,44,608);for(const y of[150,330,500])c.fillRect(0,y,832,44);c.strokeStyle=t.accent+'60';c.lineWidth=2;c.setLineDash([14,12]);c.beginPath();for(const x of[118,294,518,758]){c.moveTo(x,0);c.lineTo(x,608)}for(const y of[172,352,522]){c.moveTo(0,y);c.lineTo(832,y)}c.stroke();c.setLineDash([])},
 circuits(c,r,t){c.lineWidth=2;for(let i=0;i<80;i++){let x=(r()*52|0)*16+8,y=(r()*38|0)*16+8;c.strokeStyle=t.accent+(i%4?'2e':'70');c.beginPath();c.moveTo(x,y);for(let k=0;k<4;k++){r()<.5?x+=((r()*7|0)-3)*16:y+=((r()*7|0)-3)*16;c.lineTo(x,y)}c.stroke();c.fillStyle=t.accent+'90';c.fillRect(x-3,y-3,6,6)}},
 grid(c,r,t){c.strokeStyle=t.accent+'30';c.lineWidth=1;c.beginPath();for(let x=0;x<=832;x+=32){c.moveTo(x,0);c.lineTo(x,608)}for(let y=0;y<=608;y+=32){c.moveTo(0,y);c.lineTo(832,y)}c.stroke();c.fillStyle=t.accent+'1c';for(let i=0;i<60;i++)c.fillRect((r()*26|0)*32+3,(r()*19|0)*32+3,26,26)},
 craters(c,r,t){for(let i=0;i<46;i++){const x=r()*832,y=r()*608,R=7+r()*r()*46;c.fillStyle=t.noise[1];c.beginPath();c.arc(x,y,R,0,7);c.fill();c.strokeStyle=t.accent+'30';c.lineWidth=2;c.beginPath();c.arc(x,y,R,.6,2.8);c.stroke()}},
 stars(c,r,t){for(let i=0;i<420;i++){c.fillStyle=i%7?'#ffffff':t.accent;c.globalAlpha=.15+r()*.55;const s=r()<.08?3:1.4;c.fillRect(r()*832,r()*608,s,s)}c.globalAlpha=1},
 veins(c,r,t){for(const[w,a]of[[9,'20'],[3,'70'],[1,'d0']]){let q=9;const rr=()=>(q=(q*16807)%2147483647)/2147483647;c.strokeStyle=(w===1?'#fff0b0':t.accent)+(w===1?'70':a);c.lineWidth=w;for(let i=0;i<26;i++){let x=rr()*832,y=rr()*608,d=rr()*7;c.beginPath();c.moveTo(x,y);for(let k=0;k<7;k++){d+=(rr()-.5)*1.5;x+=Math.cos(d)*22;y+=Math.sin(d)*22;c.lineTo(x,y)}c.stroke()}}},
 gears(c,r,t){for(const[x,y,R]of[[180,170,110],[416,330,140],[660,180,96],[120,470,84],[690,460,120]]){c.strokeStyle=t.accent+'30';c.lineWidth=10;c.beginPath();c.arc(x,y,R,0,7);c.stroke();c.lineWidth=5;c.beginPath();c.arc(x,y,R*.4,0,7);c.stroke();c.fillStyle=t.accent+'30';for(let k=0;k<14;k++){c.save();c.translate(x,y);c.rotate(k*.4488);c.fillRect(-7,-R-15,14,14);if(k%2)c.fillRect(-2,-R,4,R*.6);c.restore()}}},
 scales(c,r,t){c.lineWidth=2;for(let j=0;j<27;j++)for(let i=0;i<28;i++){c.strokeStyle=(i+j)%5?t.noise[1]:t.accent+'30';c.beginPath();c.arc(i*32+(j%2)*16,j*24,17,0,3.15);c.stroke()}},
 swirl(c,r,t){for(let i=0;i<2600;i++){const a=r()*15,R=a*30+r()*34,x=416+Math.cos(a+(i%2)*3.14)*R,y=304+Math.sin(a+(i%2)*3.14)*R*.72;c.fillStyle=i%5?t.accent+'34':'#ffffff60';c.fillRect(x,y,2+r()*3,2+r()*2)}const g=c.createRadialGradient(416,304,0,416,304,170);g.addColorStop(0,t.accent+'70');g.addColorStop(1,t.accent+'00');c.fillStyle=g;c.fillRect(240,130,350,350)}
};
// Weather is worked out from the clock alone, so both co-op players see the same thing.
function drawWeather(c,t,time){
  const kind=t.weather;if(!kind)return;const W=832,H=608,h=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)},wrap=(v,m)=>((v%m)+m)%m;
  const fall=(n,vx,vy,draw)=>{for(let i=0;i<n;i++){const s=.6+h(i,3)*.8;draw(wrap(h(i,1)*W+time*vx*s,W+40)-20,wrap(h(i,2)*H+time*vy*s,H+40)-20,s,i)}};
  c.save();
  if(kind==='rain'||kind==='acid'||kind==='storm'){c.strokeStyle=kind==='acid'?'#d2ff5070':'#cfe4ff58';c.lineWidth=1.3;c.beginPath();fall(kind==='storm'?120:80,-90,620,(x,y,s)=>{c.moveTo(x,y);c.lineTo(x+2,y-13*s)});c.stroke();if(kind==='storm'){const k=time%7;if(k<.12||(k>.2&&k<.27)){c.fillStyle='#ffffff20';c.fillRect(0,0,W,H)}}}
  else if(kind==='snow'){c.fillStyle='#ffffffb0';fall(90,24,46,(x,y,s)=>{c.beginPath();c.arc(x+Math.sin(time+x*.02)*8,y,1.6*s,0,7);c.fill()})}
  else if(kind==='sand'){c.fillStyle=t.accent+'50';fall(110,330,26,(x,y,s)=>c.fillRect(x,y,14*s,1.4))}
  else if(kind==='petal'||kind==='leaf'){c.fillStyle=t.accent+'b0';fall(38,34,42,(x,y,s,i)=>{c.save();c.translate(x+Math.sin(time*1.4+i)*14,y);c.rotate(time*1.3+i);c.beginPath();c.ellipse(0,0,(kind==='leaf'?5:3.6)*s,2*s,0,0,7);c.fill();c.restore()})}
  else if(kind==='ember'){fall(60,14,-52,(x,y,s,i)=>{c.globalAlpha=.35+.35*Math.sin(time*5+i);c.fillStyle=i%3?t.accent:'#ffe08a';c.fillRect(x+Math.sin(time*2+i)*6,y,2.4*s,2.4*s)})}
  else if(kind==='spore'||kind==='firefly'){const n=kind==='firefly'?46:34;for(let i=0;i<n;i++){const x=h(i,1)*W+Math.sin(time*.4+i)*40,y=h(i,2)*H+Math.cos(time*.33+i*2)*34;c.globalAlpha=.25+.3*Math.sin(time*2+i*1.7);c.fillStyle=t.accent;c.beginPath();c.arc(x,y,2,0,7);c.fill();c.globalAlpha*=.3;c.beginPath();c.arc(x,y,6,0,7);c.fill()}}
  else if(kind==='bubble'){c.strokeStyle='#d8ffff70';c.lineWidth=1.2;fall(40,6,-40,(x,y,s,i)=>{c.beginPath();c.arc(x+Math.sin(time*2+i)*5,y,1.5+3*s,0,7);c.stroke()})}
  else if(kind==='fog'){for(let i=0;i<7;i++){const x=wrap(h(i,1)*W+time*12*(i%2?1:-1),W+400)-200,y=h(i,2)*H,g=c.createRadialGradient(x,y,0,x,y,190);g.addColorStop(0,'#dcebe626');g.addColorStop(1,'#dcebe600');c.fillStyle=g;c.fillRect(x-190,y-190,380,380)}}
  else if(kind==='aurora'){for(let k=0;k<3;k++){c.strokeStyle=k===1?'#b48aff18':t.accent+'1c';c.lineWidth=54;c.beginPath();for(let x=-40;x<=880;x+=40)c.lineTo(x,110+k*170+Math.sin(x*.008+time*.35+k)*46);c.stroke()}}
  else if(kind==='star'){for(let i=0;i<60;i++){c.globalAlpha=.25+.35*Math.sin(time*1.6+i*2.3);c.fillStyle=i%4?'#ffffff':t.accent;c.fillRect(h(i,1)*W,h(i,2)*H,2,2)}}
  else if(kind==='comet'){c.lineWidth=2;fall(9,-260,150,(x,y,s)=>{const g=c.createLinearGradient(x,y,x+70*s,y-40*s);g.addColorStop(0,'#ffffffa0');g.addColorStop(1,t.accent+'00');c.strokeStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+70*s,y-40*s);c.stroke()})}
  c.restore();
}
