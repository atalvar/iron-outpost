'use strict';
// Names are intentionally aliases, not accounts. Only nickname, clear time and score are public.
const RECORD_ORIGIN=location.hostname.endsWith('.chatgpt.site')?'':'https://iron-outpost-arcade.sacredadage64.chatgpt.site';
let playerNickname='',nicknameCallback=null,recordsRequest=0,lastRecordNotice='';
try{playerNickname=validNickname(localStorage.getItem('iron-outpost-name'))||''}catch{}
function validNickname(value){let name=typeof value==='string'?value.trim().replace(/ +/g,' '):'';return /^[\p{L}\p{N} _.-]{2,20}$/u.test(name)?name:null}
function displayPilotName(i){return network?(i===1?network.hostName:network.guestName)||(network.role===(i===1?'host':'guest')?playerNickname:''):i===1?playerNickname:''}
function requireNickname(callback,change=false){
  if(playerNickname&&!change){callback?.();return}
  nicknameCallback=callback;$('nicknameInput').value=playerNickname;$('nicknameError').textContent='';
  $('nicknameDialog').showModal();$('nicknameInput').focus();
}
$('nicknameForm').addEventListener('submit',e=>{e.preventDefault();const name=validNickname($('nicknameInput').value);if(!name){$('nicknameError').textContent='Use 2–20 letters, numbers, spaces, dots, hyphens or underscores.';return}playerNickname=name;try{localStorage.setItem('iron-outpost-name',name)}catch{}$('nicknameDialog').close();updateHUD(true);const callback=nicknameCallback;nicknameCallback=null;callback?.()});
$('cancelNickname').onclick=()=>{$('nicknameDialog').close();nicknameCallback=null};
$('nicknameDialog').addEventListener('cancel',()=>{nicknameCallback=null});
async function recordsCall(action,body){const r=await fetch(RECORD_ORIGIN+'/api/records/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Records unavailable');return d}
async function submitClear(sector,clearMs,score){
  if(network?.role==='guest'||!playerNickname)return;
  const coop=mode===2,body={mode:coop?'coop':'solo',sector,clearMs,score,name:playerNickname};
  if(coop){if(!network?.guestName)return;body.code=network.code;body.token=network.token}
  try{const data=await recordsCall('submit',body);lastRecordNotice=data.personalBest?'New leaderboard best saved!':'Sector clear time recorded.'}
  catch{lastRecordNotice='Record could not be uploaded. Your game continues normally.'}
}
async function loadRecords(){
  const req=++recordsRequest,sector=Math.min(500,Math.max(1,Math.floor(Number($('recordSector').value)||1))),recordMode=$('recordMode').value;
  $('recordSector').value=sector;$('recordRows').replaceChildren();$('recordStatus').textContent='Loading records…';
  try{const d=await recordsCall('list',{sector,mode:recordMode});if(req!==recordsRequest)return;
    $('recordStatus').textContent=lastRecordNotice||(d.records.length?'Top '+d.records.length+' · fastest time first':'No clears recorded for this sector yet.');
    d.records.forEach((r,i)=>{const tr=document.createElement('tr');for(const value of [i+1,r.display_name,formatClearTime(r.clear_ms),r.score]){let td=document.createElement('td');td.textContent=String(value);tr.appendChild(td)}$('recordRows').appendChild(tr)})
  }catch(e){if(req===recordsRequest)$('recordStatus').textContent=e.message||'Leaderboard unavailable.'}
}
$('leaderboards').onclick=()=>{if(state==='playing'&&!network)pause();$('recordMode').value=mode===2?'coop':'solo';$('recordSector').value=stage;$('recordDialog').showModal();loadRecords()};
$('closeRecords').onclick=()=>{$('recordDialog').close();recordsRequest++};
$('recordMode').onchange=loadRecords;$('recordSector').onchange=loadRecords;$('refreshRecords').onclick=loadRecords;
$('changeNickname').onclick=()=>{if(network||state==='playing'||state==='paused'){$('recordStatus').textContent='Return to the main menu to change your nickname.';return}$('recordDialog').close();requireNickname(()=>{$('recordDialog').showModal();loadRecords()},true)};
