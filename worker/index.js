const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:CORS});
const letters='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>letters[v%letters.length]).join('');
const token=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
const cleanCode=value=>String(value??'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
const codeValid=code=>/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code);
const tokenValid=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const cleanName=value=>{let name=typeof value==='string'?value.trim().replace(/ +/g,' '):'';return /^[\p{L}\p{N} _.-]{2,20}$/u.test(name)?name:null};
const ttl=2*60*60*1000;
async function roomAPI(req,env,path){
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
  if(req.method!=='POST')return json({error:'POST required'},405);
  if(!env.DB)return json({error:'Multiplayer storage is not available'},503);
  let raw=await req.text();if(raw.length>160000)return json({error:'Packet too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid packet'},400)}if(!b||typeof b!=='object')return json({error:'Invalid packet'},400);
  const now=Date.now(),db=env.DB;
  if(path==='/api/room/create'){
    const host=token(),code=randomCode();
    await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 50)').bind(now).run();
    await db.prepare('INSERT INTO rooms (code, host_token, host_seen, expires, host_name) VALUES (?, ?, ?, ?, ?)').bind(code,host,now,now+ttl,cleanName(b.name)).run();
    return json({code,token:host,role:'host',hostName:cleanName(b.name)});
  }
  const code=cleanCode(b.code);if(!codeValid(code))return json({error:'Enter an eight-character room code'},400);
  if(path==='/api/room/join'){
    const guest=token(),id=crypto.randomUUID();
    const result=await db.prepare('UPDATE rooms SET guest_token=?,guest_id=?,guest_seen=?,guest_name=?,offer=NULL,answer=NULL,snapshot=NULL,guest_input=NULL WHERE code=? AND expires>? AND host_seen>? AND (guest_token IS NULL OR guest_seen<?)').bind(guest,id,now,cleanName(b.name),code,now,now-30000,now-25000).run();
    if(!result.meta.changes)return json({error:'Room not found, host offline, or room already full'},409);
    return json({code,token:guest,role:'guest',guestId:id,guestName:cleanName(b.name)});
  }
  const role=b.role==='host'?'host':b.role==='guest'?'guest':null;if(!role||!tokenValid(b.token))return json({error:'Room credentials required'},401);
  const row=await db.prepare('SELECT * FROM rooms WHERE code=? AND expires>?').bind(code,now).first();
  if(!row||row[role+'_token']!==b.token)return json({error:'Room expired or connection replaced'},410);
  if(path==='/api/room/leave'){
    if(role==='host')await db.prepare('DELETE FROM rooms WHERE code=? AND host_token=?').bind(code,b.token).run();
    else await db.prepare('UPDATE rooms SET guest_token=NULL,guest_id=NULL,guest_seen=0,guest_name=NULL,offer=NULL,answer=NULL,guest_input=NULL WHERE code=? AND guest_token=?').bind(code,b.token).run();
    return json({ok:true});
  }
  if(path!=='/api/room/sync')return json({error:'Unknown room action'},404);
  const signal=x=>typeof x==='string'&&x.length<=40000?x:null;
  const packet=(x,max)=>x!=null&&JSON.stringify(x).length<=max?JSON.stringify(x):null;
  let st;
  if(role==='host'){
    st=db.prepare('UPDATE rooms SET host_seen=?,expires=?,offer=COALESCE(?,offer),snapshot=COALESCE(?,snapshot) WHERE code=? AND host_token=? AND (guest_id IS ? OR ? IS NULL)').bind(now,now+ttl,signal(b.offer),packet(b.snapshot,100000),code,b.token,b.guestId??null,b.guestId??null);
  }else{
    st=db.prepare('UPDATE rooms SET guest_seen=?,answer=COALESCE(?,answer),guest_input=COALESCE(?,guest_input) WHERE code=? AND guest_token=?').bind(now,signal(b.answer),packet(b.input&&{...b.input,received:now},1024),code,b.token);
  }
  const results=await db.batch([st,db.prepare('SELECT guest_id,host_seen,guest_seen,host_name,guest_name,offer,answer,snapshot,guest_input FROM rooms WHERE code=?').bind(code)]);
  const r=results[1].results[0];if(!r)return json({error:'Room closed'},410);
  const parse=v=>v?JSON.parse(v):null;
  return json({guestId:r.guest_id,hostName:r.host_name,guestName:r.guest_name,hostOnline:r.host_seen>now-15000,guestOnline:!!r.guest_id&&r.guest_seen>now-15000,offer:role==='guest'?r.offer:null,answer:role==='host'?r.answer:null,snapshot:role==='guest'?parse(r.snapshot):null,input:role==='host'&&r.guest_input&&parse(r.guest_input).received>now-1200?parse(r.guest_input):null});
}
// Sector records are browser-reported times, validated and deduplicated by nickname/team.
async function recordsAPI(req,env,path){
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
  if(req.method!=='POST')return json({error:'POST required'},405);
  if(!env.DB)return json({error:'Leaderboard storage unavailable'},503);
  const raw=await req.text();if(raw.length>4096)return json({error:'Packet too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid packet'},400)}
  if(!b||!['solo','coop'].includes(b.mode)||!Number.isInteger(b.sector)||b.sector<1||b.sector>500)return json({error:'Invalid sector or mode'},400);
  const db=env.DB;
  const ruleset=b.ruleset??'previous';if(!['previous','rebalanced'].includes(ruleset))return json({error:'Invalid ruleset'},400);
  const prefix=ruleset==='rebalanced'?'rebalanced:':'';
  if(path==='/api/records/list'){
    const rows=await db.prepare("SELECT display_name,clear_ms,score FROM sector_records WHERE mode=? AND sector=? AND (CASE WHEN ?=1 THEN entrant_key LIKE ? ELSE entrant_key NOT LIKE '%:%' END) ORDER BY clear_ms ASC,score DESC,recorded_at ASC LIMIT 20").bind(b.mode,b.sector,ruleset==='rebalanced'?1:0,prefix+'%').all();
    return json({records:rows.results});
  }
  if(path!=='/api/records/submit')return json({error:'Unknown action'},404);
  if(!Number.isInteger(b.clearMs)||b.clearMs<3000||b.clearMs>7200000||!Number.isInteger(b.score)||b.score<0||b.score>100000000)return json({error:'Invalid clear time or score'},400);
  let names;
  if(b.mode==='coop'){
    if(!codeValid(cleanCode(b.code))||!tokenValid(b.token))return json({error:'Host room credentials required'},401);
    const room=await db.prepare('SELECT host_name,guest_name,host_token,guest_seen FROM rooms WHERE code=? AND expires>?').bind(cleanCode(b.code),Date.now()).first();
    if(!room||room.host_token!==b.token||!room.host_name||!room.guest_name||Date.now()-room.guest_seen>30000)return json({error:'Both named co-op players must be connected'},403);
    names=[room.host_name,room.guest_name];
  }else{
    const name=cleanName(b.name);if(!name)return json({error:'Choose a valid nickname'},400);names=[name];
  }
  const key=prefix+names.map(n=>n.toLowerCase()).sort().join('|'),display=names.join(' + ');
  const result=await db.prepare('INSERT INTO sector_records(mode,sector,entrant_key,display_name,clear_ms,score,recorded_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(mode,sector,entrant_key) DO UPDATE SET display_name=excluded.display_name,clear_ms=excluded.clear_ms,score=excluded.score,recorded_at=excluded.recorded_at WHERE excluded.clear_ms<sector_records.clear_ms OR (excluded.clear_ms=sector_records.clear_ms AND excluded.score>sector_records.score)').bind(b.mode,b.sector,key,display,b.clearMs,b.score,Date.now()).run();
  return json({ok:true,personalBest:result.meta.changes>0});
}
export default {async fetch(req,env){const path=new URL(req.url).pathname;if(path.startsWith('/api/records/')){try{return await recordsAPI(req,env,path)}catch(e){console.error('Leaderboard request failed',e?.message);return json({error:'Leaderboard service unavailable. Please retry.'},503)}}if(path.startsWith('/api/room/')){try{return await roomAPI(req,env,path)}catch(e){console.error('Multiplayer request failed',e?.message);return json({error:'Room service unavailable. Please retry.'},503)}}if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});const body=ASSETS[path];if(body===undefined)return new Response('Not found',{status:404});let type=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html';return new Response(req.method==='HEAD'?null:body,{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})}};
