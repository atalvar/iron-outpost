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
$('nicknameForm').addEventListener('submit',e=>{e.preventDefault();const name=validNickname($('nicknameInput').value);if(!name){$('nicknameError').textContent='Use 2–20 letters, numbers, spaces, dots, hyphens or underscores.';return}playerNickname=name;try{localStorage.setItem('iron-outpost-name',name)}catch{}$('nicknameDialog').close();updateHUD(true);const callback=nicknameCallback;nicknameCallback=null;callback?.()});
$('cancelNickname').onclick=()=>{$('nicknameDialog').close();nicknameCallback=null};
$('nicknameDialog').addEventListener('cancel',()=>{nicknameCallback=null});
async function recordsCall(action,body){const r=await fetch(RECORD_ORIGIN+'/api/records/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Records unavailable');return d}
function currentRecordSelection(){
  return {mode:network||mode===2?'coop':'solo',sector:Math.min(500,Math.max(1,stage)),ruleset:'rebalanced'};
}
function selectedRecords(){
  return {mode:$('recordMode').value==='coop'?'coop':'solo',sector:Math.min(500,Math.max(1,Math.floor(Number($('recordSector').value)||1))),ruleset:$('recordRuleset').value==='previous'?'previous':'rebalanced'};
}
const recordKey=({mode,sector,ruleset})=>mode+':'+sector+':'+(ruleset||'rebalanced');
function showRecordNotice(key,message){lastNoticeKey=key;lastRecordNotice=message;if(recordKey(selectedRecords())===key)$('recordStatus').textContent=message}
async function submitClear(sector,clearMs,score){
  if(network?.role==='guest'||!playerNickname)return;
  const coop=mode===2,body={mode:coop?'coop':'solo',sector,clearMs,score,name:playerNickname,ruleset:'rebalanced'},key=recordKey(body);
  if(coop){if(!network?.guestName)return;body.code=network.code;body.token=network.token}
  try{
    const data=await recordsCall('submit',body);
    showRecordNotice(key,data.personalBest?'New best time saved!':'Sector clear time recorded.');
    if(recordKey(selectedRecords())===key)loadRecords(true);
  }catch{showRecordNotice(key,'Record could not be uploaded.')}
}
async function loadRecords(quiet=false){
  const selection=selectedRecords(),key=recordKey(selection),req=++recordsRequest;
  $('recordSector').value=selection.sector;
  if(!quiet||key!==lastLoadedKey){$('recordRows').replaceChildren();$('recordStatus').textContent='Loading records…'}
  try{
    const d=await recordsCall('list',selection);
    if(req!==recordsRequest)return;
    $('recordRows').replaceChildren();
    $('recordStatus').textContent=lastNoticeKey===key&&lastRecordNotice?lastRecordNotice:d.records.length?'Top '+d.records.length+' · '+(selection.mode==='coop'?'Online co-op':'Single player'):'No clears recorded yet.';
    d.records.forEach((r,i)=>{
      const tr=document.createElement('tr');
      if(playerNickname&&r.display_name.split(' + ').some(n=>n.toLowerCase()===playerNickname.toLowerCase()))tr.classList.add('own-record');
      for(const value of [i+1,r.display_name,formatClearTime(r.clear_ms),r.score]){let td=document.createElement('td');td.textContent=String(value);tr.appendChild(td)}
      $('recordRows').appendChild(tr)
    });
    lastLoadedKey=key;
  }catch(e){if(req===recordsRequest)$('recordStatus').textContent=e.message||'Leaderboard unavailable.'}
}
// Follow sector and game-mode transitions; manual browsing stays selected until the match changes.
function syncRecordsToGame(){
  const selection=currentRecordSelection(),key=recordKey(selection);
  if(key!==lastGameSelection){
    lastGameSelection=key;$('recordMode').value=selection.mode;$('recordSector').value=selection.sector;$('recordRuleset').value=selection.ruleset;lastClearSeen=null;loadRecords();
  }
  if(clearTime!=null&&clearTime!==lastClearSeen&&state==='playing'){
    lastClearSeen=clearTime;
    if(network?.role==='guest')setTimeout(()=>{if(recordKey(selectedRecords())===key)loadRecords(true)},1200);
  }
  if(clearTime==null)lastClearSeen=null;
}
$('leaderboards').onclick=()=>{$('recordPanel').scrollIntoView({block:'nearest',behavior:'smooth'});$('recordPanel').focus({preventScroll:true});loadRecords(true)};
$('recordRuleset').onchange=()=>loadRecords();$('recordMode').onchange=()=>loadRecords();$('recordSector').onchange=()=>loadRecords();$('refreshRecords').onclick=()=>loadRecords(true);
$('changeNickname').onclick=()=>{if(network||state==='playing'||state==='paused'){$('recordStatus').textContent='Return to the main menu to change your nickname.';return}requireNickname(()=>loadRecords(true),true)};
syncRecordsToGame();
setInterval(()=>{if(!document.hidden)loadRecords(true)},15000);

// Keep the desktop sidebar height tied to the actual rendered battlefield card.
function syncSidebarHeight(){
  const game=$('gameWindow'),sidebar=$('gameSidebar');
  if(typeof game?.getBoundingClientRect!=='function'||!sidebar?.style)return;
  sidebar.style.setProperty('--game-window-height',game.getBoundingClientRect().height+'px');
}
syncSidebarHeight();
if(typeof ResizeObserver==='function'){const game=$('gameWindow');if(game){const observer=new ResizeObserver(syncSidebarHeight);observer.observe(game)}}
if(typeof window!=='undefined')window.addEventListener('resize',syncSidebarHeight);
