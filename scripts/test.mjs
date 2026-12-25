import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile('drizzle/0000_arcade_rooms.sql','utf8'));sql.exec(await readFile('drizzle/0001_sector_records.sql','utf8'));
function makeStatement(q){const stmt=sql.prepare(q);let params=[];return{bind(...p){params=p;return this},async run(){return{meta:{changes:stmt.run(...params).changes}}},async first(){return stmt.get(...params)},async all(){return{results:stmt.all(...params)}},q}}
const env={DB:{prepare:makeStatement,async batch(stmts){let result=[];for(const st of stmts)result.push(st.q.startsWith('SELECT')?await st.all():await st.run());return result}}};
async function call(action,body={}){let res=await worker.fetch(new Request('https://test.invalid/api/room/'+action,{method:'POST',body:JSON.stringify(body)}),env);return{status:res.status,...await res.json()}}
let h=await call('create');assert.equal(h.status,200);assert.equal(h.code.length,8);let g=await call('join',{code:h.code});assert.equal(g.status,200);assert.equal((await call('join',{code:h.code})).status,409);assert.equal((await call('sync',{...h,token:'a'.repeat(64)})).status,410);
let res=await call('sync',{...h,guestId:g.guestId,offer:'offer',snapshot:{seq:1,state:'playing'}});assert.equal(res.guestId,g.guestId);assert.equal(res.guestOnline,true);
res=await call('sync',{...g,answer:'answer',input:{dir:1,fire:true}});assert.equal(res.offer,'offer');assert.equal(res.snapshot.seq,1);res=await call('sync',{...h,guestId:g.guestId});assert.equal(res.answer,'answer');assert.equal(res.input.dir,1);assert.equal(res.input.fire,true);assert.equal((await call('leave',g)).status,200);assert.equal((await call('join',{code:h.code})).status,200);assert.equal((await call('leave',h)).status,200);assert.equal((await call('sync',h)).status,410);assert.equal((await worker.fetch(new Request('https://test.invalid/'),env)).status,200);assert.equal((await worker.fetch(new Request('https://test.invalid/online.js'),env)).status,200);console.log('Two-client room create/join/auth/sync/leave and static routes passed');
async function records(action,body={}){const res=await worker.fetch(new Request('https://test.invalid/api/records/'+action,{method:'POST',body:JSON.stringify(body)}),env);return{status:res.status,...await res.json()}}
const solo={mode:'solo',sector:1,name:'Alari',clearMs:32000,score:4000};
assert.equal((await records('submit',solo)).personalBest,true);
assert.equal((await records('submit',{...solo,clearMs:33000})).personalBest,false);
assert.equal((await records('submit',{...solo,clearMs:28000})).personalBest,true);
assert.equal((await records('submit',{...solo,name:'Player Two',clearMs:26000})).status,200);
assert.equal((await records('submit',{...solo,name:'<script>'})).status,400);
assert.equal((await records('submit',{...solo,clearMs:100})).status,400);
let ranked=await records('list',{mode:'solo',sector:1});assert.deepEqual(ranked.records.map(r=>r.display_name),['Player Two','Alari']);assert.equal(ranked.records[1].clear_ms,28000);
assert.equal((await records('list',{mode:'solo',sector:2})).records.length,0);
const h2=await call('create',{name:'Host Tank'}),g2=await call('join',{code:h2.code,name:'Guest Tank'});
const sync2=await call('sync',{...h2,guestId:g2.guestId});assert.equal(sync2.guestName,'Guest Tank');assert.equal(sync2.hostName,'Host Tank');
assert.equal((await records('submit',{mode:'coop',sector:1,code:h2.code,token:g2.token,clearMs:24000,score:5000})).status,403);
assert.equal((await records('submit',{mode:'coop',sector:1,code:h2.code,token:h2.token,clearMs:24000,score:5000})).status,200);
assert.equal((await records('list',{mode:'coop',sector:1})).records[0].display_name,'Host Tank + Guest Tank');
assert.equal((await records('list',{mode:'solo',sector:1})).records.length,2);
assert.equal((await worker.fetch(new Request('https://test.invalid/records.js'),env)).status,200);
console.log('Public solo/co-op sector rankings, best-time updates, nicknames, validation, and authenticated team submissions passed.');
// Balance-specific records keep the earlier times available but cannot mix with new waves.
assert.equal((await records('submit',{...solo,ruleset:'rebalanced',clearMs:42000})).personalBest,true);
assert.equal((await records('list',{mode:'solo',sector:1,ruleset:'rebalanced'})).records[0].clear_ms,42000);
assert.equal((await records('list',{mode:'solo',sector:1,ruleset:'previous'})).records.length,2);
assert.equal((await records('list',{mode:'solo',sector:1})).records[1].clear_ms,28000);
assert.equal((await records('list',{mode:'solo',sector:1,ruleset:'invalid'})).status,400);
console.log('Previous and rebalanced leaderboard records remain separated.');
