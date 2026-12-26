'use strict';
// Original background music, composed on the fly: every sector gets its own key, tune and tempo in the style of its setting.
const MUSIC_STYLES={ // bpm, scale, chords, lead wave, bass wave, drums 0-3, arpeggio, how busy the tune is
 march:[104,[0,2,3,5,7,8,10],[0,5,3,4],'square','triangle',3,0,.5],frost:[76,[0,2,3,7,9],[0,3,1,4],'sine','sine',0,1,.36],desert:[92,[0,1,4,5,7,8,10],[0,1,0,3],'triangle','triangle',2,0,.55],
 city:[96,[0,3,5,6,7,10],[0,2,3,1],'triangle','sawtooth',2,1,.4],lava:[110,[0,1,3,5,6,8,10],[0,1,4,1],'sawtooth','sawtooth',3,0,.4],forest:[88,[0,2,4,7,9],[0,3,1,2],'triangle','sine',1,1,.5],
 factory:[118,[0,2,3,5,7,10],[0,0,3,5],'square','square',3,1,.35],harbour:[84,[0,2,4,5,7,9,10],[0,4,3,4],'triangle','triangle',1,1,.45],temple:[80,[0,2,3,6,7,8,11],[0,3,0,4],'sine','triangle',1,0,.5],
 space:[72,[0,2,4,6,7,9,11],[0,1,4,1],'sine','sine',0,1,.3],swamp:[78,[0,3,5,6,7,10],[0,0,2,3],'sine','triangle',1,0,.42],neon:[122,[0,2,3,5,7,8,10],[0,5,2,6],'sawtooth','sawtooth',3,1,.42],
 dream:[82,[0,2,4,7,9,11],[0,3,1,4],'sine','sine',0,1,.45],boss:[132,[0,1,3,5,7,8,10],[0,1,0,5],'sawtooth','sawtooth',3,1,.5]
};
let musicOn=true,musicLevel=.35,musicBus=null,musicSong=null,musicNoise=null;
try{musicOn=localStorage.getItem('iron-outpost-music')!=='0';const v=localStorage.getItem('iron-outpost-music-level');if(v!=null&&v>=0&&v<=1)musicLevel=+v}catch{}
function composeSong(sector){
  const [bpm,scale,chords,lead,bass,drums,arp,busy]=MUSIC_STYLES[THEMES[(sector-1)%THEMES.length].music];let s=sector*7919+11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const riff=()=>{let d=Math.floor(r()*5);return Array.from({length:16},(_,i)=>{if(r()>(i%4===0?busy+.35:i%2===0?busy:busy*.35))return null;d=Math.max(-1,Math.min(9,d+Math.floor(r()*5)-2));return d})};
  const a=riff(),b=riff(),end=a.map((n,i)=>i<8?n:b[i]);
  return {sector,step:60/(bpm+Math.floor(r()*9)-4)/4,scale,chords:r()<.5?chords:[chords[0],chords[2],chords[1],chords[3]],lead,bass,drums,arp,root:41+Math.floor(r()*10),riffs:[a,a,b,end,a,end,b,b],walk:r()<.5,at:0,pos:0};
}
function noteHz(song,degree,octave){const n=song.scale.length,o=Math.floor(degree/n);return 440*2**((song.root+song.scale[((degree%n)+n)%n]+12*(o+octave)-69)/12)}
function musicNote(type,hz,at,len,level){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0008,at+len);o.connect(g);g.connect(musicBus);o.start(at);o.stop(at+len+.02)}
function musicHit(at,len,level,hz){const s=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();s.buffer=musicNoise;f.type='bandpass';f.frequency.value=hz;g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0008,at+len);s.connect(f);f.connect(g);g.connect(musicBus);s.start(at);s.stop(at+len)}
function musicStep(song,at){
  const i=song.pos%16,bar=Math.floor(song.pos/16),chord=song.chords[bar%4],riff=song.riffs[bar%8],soft=song.lead==='square'||song.lead==='sawtooth'?.09:.2,st=song.step;
  if(song.walk?i%4===0:i===0||i===6||i===10)musicNote(song.bass,noteHz(song,chord+(song.walk&&i===12?2:0),0),at,st*3.4,song.bass==='sine'||song.bass==='triangle'?.3:.11);
  if(riff[i]!=null&&bar%16<14)musicNote(song.lead,noteHz(song,chord+riff[i],2),at,st*(i%4?2.2:3.6),soft);
  if(song.arp&&i%2===0)musicNote('triangle',noteHz(song,chord+[0,2,4,2][(i/2)%4],bar%2?2:1),at,st*1.8,.07);
  if(i===0&&bar%2===0)for(const d of[0,2,4])musicNote('sine',noteHz(song,chord+d,1),at,st*30,.05);
  if(song.drums>=1&&i%8===0)musicNote('sine',58,at,.13,.3);
  if(song.drums>=2&&i%8===4)musicHit(at,.09,.12,1700);
  if(song.drums>=3&&i%2===0)musicHit(at,.03,.05,7200);
  song.pos++;
}
// Schedules a little ahead, so the tune stays steady while the game is busy.
function musicTick(){
  if(!audioCtx||audioCtx.state!=='running')return;
  if(!musicBus){musicBus=audioCtx.createGain();musicBus.gain.value=0;const low=audioCtx.createBiquadFilter();low.type='lowpass';low.frequency.value=2400;musicBus.connect(low);low.connect(audioCtx.destination);musicNoise=audioCtx.createBuffer(1,audioCtx.sampleRate/4,audioCtx.sampleRate);const d=musicNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const now=audioCtx.currentTime,on=musicOn&&musicLevel>0&&!document.hidden;
  musicBus.gain.setTargetAtTime(on?musicLevel**1.5*.5*(state==='paused'||state==='over'?.4:1):0,now,.12);
  if(!on)return;
  if(!musicSong||musicSong.sector!==stage){musicSong=composeSong(stage);musicSong.at=now+(state==='playing'?1.7:.15)}
  if(musicSong.at<now-.3)musicSong.at=now+.05;
  while(musicSong.at<now+.3){musicStep(musicSong,musicSong.at);musicSong.at+=musicSong.step}
}
setInterval(musicTick,90);
