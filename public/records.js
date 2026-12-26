'use strict';
// Names are intentionally aliases, not accounts. Only nickname, clear time and score are public.
const RECORD_ORIGIN=location.hostname.endsWith('.chatgpt.site')?'':'https://iron-outpost-arcade.sacredadage64.chatgpt.site';
let playerNickname='',nicknameCallback=null,recordsRequest=0,lastRecordNotice='',lastNoticeKey='',lastGameSelection='',lastClearSeen=null,lastLoadedKey='';
try{playerNickname=validNickname(localStorage.getItem('iron-outpost-name'))||''}catch{}
function validNickname(value){let name=typeof value==='string'?value.trim().replace(/ +/g,' '):'';return /^[\p{L}\p{N} _.-]{2,20}$/u.test(name)?name:null}
function displayPilotName(i){return network?(i===1?network.hostName:network.guestName)||(network.role===(i===1?'host':'guest')?playerNickname:''):i===1?playerNickname:''}
function requireNickname(callback,change=false){
  if(playerNickname&&!change){callback?.();return}
  nicknameCallback=callback;$('nicknameInput').value=playerNickname;$('nicknameError').textContent='';
  $('nicknameDialog').showModal();$('nicknameInput').focus();
}
$('nicknameForm').addEventListener('submit',e=>{e.preventDefault();const name=validNickname($('nicknameInput').value);if(!name){$('nicknameError').textContent='Use 2–20 letters or numbers.';return}playerNickname=name;try{localStorage.setItem('iron-outpost-name',name)}catch{}$('nicknameDialog').close();updateHUD(true);const callback=nicknameCallback;nicknameCallback=null;callback?.()});
$('cancelNickname').onclick=()=>{$('nicknameDialog').close();nicknameCallback=null};
$('nicknameDialog').addEventListener('cancel',()=>{nicknameCallback=null});
async function recordsCall(action,body){const r=await fetch(RECORD_ORIGIN+'/api/records/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Records unavailable');return d}
// The list follows the sector on screen. Only solo or co-op can be picked by hand.
let recordMode='solo';
const selectedRecords=()=>({mode:recordMode,sector:clamp(stage,1,500),ruleset:'rebalanced'});
const recordKey=({mode,sector,ruleset})=>mode+':'+sector+':'+ruleset;
function showRecordNotice(key,message){lastNoticeKey=key;lastRecordNotice=message;if(recordKey(selectedRecords())===key)$('recordStatus').textContent=message}
async function submitClear(sector,clearMs,score){
  if(network?.role==='guest'||!playerNickname)return;
  const coop=mode===2,body={mode:coop?'coop':'solo',sector,clearMs,score,name:playerNickname,ruleset:'rebalanced'},key=recordKey(body);
  if(coop){if(!network?.guestName)return;body.code=network.code;body.token=network.token}
  try{
    const data=await recordsCall('submit',body);
    showRecordNotice(key,data.personalBest?'New best time saved!':'');
    if(recordKey(selectedRecords())===key)loadRecords(true);
  }catch{showRecordNotice(key,'Your time could not be sent.')}
}
async function loadRecords(quiet=false){
  const selection=selectedRecords(),key=recordKey(selection),req=++recordsRequest;
  if(!quiet||key!==lastLoadedKey){$('recordRows').replaceChildren();$('recordStatus').textContent='Loading…'}
  try{
    const d=await recordsCall('list',selection);
    if(req!==recordsRequest)return;
    $('recordRows').replaceChildren();
    $('recordStatus').textContent=lastNoticeKey===key&&lastRecordNotice?lastRecordNotice:d.records.length?'':'No times yet. Be the first!';
    d.records.forEach((r,i)=>{
      const li=document.createElement('li');
      if(playerNickname&&r.display_name.split(' + ').some(n=>n.toLowerCase()===playerNickname.toLowerCase()))li.className='own-record';
      for(const value of [i+1,r.display_name,formatClearTime(r.clear_ms)]){const s=document.createElement('span');s.textContent=String(value);li.appendChild(s)}
      $('recordRows').appendChild(li)
    });
    lastLoadedKey=key;
  }catch(e){if(req===recordsRequest)$('recordStatus').textContent='The leaderboard is not answering right now.'}
}
function showRecordMode(mode){recordMode=mode;$('recordSolo').setAttribute('aria-pressed',mode==='solo');$('recordCoop').setAttribute('aria-pressed',mode==='coop');loadRecords()}
// Called with every HUD update: switches the list when the sector or game mode changes.
function syncRecordsToGame(){
  const mine=network||mode===2?'coop':'solo',key=mine+':'+stage;
  if(key!==lastGameSelection){const sameMode=lastGameSelection.startsWith(mine+':');lastGameSelection=key;lastClearSeen=null;if(sameMode)loadRecords();else showRecordMode(mine)}
  if(clearTime!=null&&clearTime!==lastClearSeen&&state==='playing'){
    lastClearSeen=clearTime;
    if(network?.role==='guest')setTimeout(()=>loadRecords(true),1200);
  }
  if(clearTime==null)lastClearSeen=null;
}
$('recordSolo').onclick=()=>showRecordMode('solo');$('recordCoop').onclick=()=>showRecordMode('coop');
$('changeNickname').onclick=()=>{if(network||state==='playing'||state==='paused'){$('recordStatus').textContent='Go to the main menu to change your name.';return}requireNickname(()=>loadRecords(true),true)};
syncRecordsToGame();
setInterval(()=>{if(!document.hidden)loadRecords(true)},15000);
