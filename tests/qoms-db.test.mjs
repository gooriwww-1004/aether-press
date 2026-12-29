// Run with @electric-sql/pglite installed in the local test environment.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
let passes=0;
async function check(name,fn){await fn();console.log('PASS '+name);passes++;}
const res={type:'research',external_id:'TEST-A',title:'시험',category:'science',author_name:'YURI',summary:'요약',body_markdown:'본문',visibility:'public'};
const col={type:'collection',external_id:'TEST-B',title:'작품',category:'music',creator_name:'GEMINI',description:'작품 설명',version:'1.0.0',changelog:'신규',visibility:'public'};
async function call(p){let r=await db.query('select public.qoms_publish_v1($1::jsonb) as receipt',[JSON.stringify(p)]);return r.rows[0].receipt;}
async function as(role,fn){await db.exec('set role '+role);try{return await fn();}finally{await db.exec('reset role');}}
try{
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create table public.posts(id int primary key); insert into public.posts values(42);");
 await db.exec(await fs.readFile(new URL('../supabase/migrations/20261229_qoms.sql',import.meta.url),'utf8'));
 await check('existing posts intact',async()=>assert.equal((await db.query('select id from posts')).rows[0].id,42));
 await check('research publish',async()=>assert.equal((await as('service_role',()=>call(res))).status,'published'));
 await check('research replay',async()=>assert.equal((await as('service_role',()=>call(res))).status,'duplicate'));
 await check('research conflicting payload',async()=>assert.equal((await as('service_role',()=>call({...res,title:'changed'}))).status,'conflict'));
 await check('internal research invisible',async()=>{await as('service_role',()=>call({...res,external_id:'INT-A',visibility:'internal'}));const r=await as('anon',()=>db.query('select external_id from qoms_research'));assert.deepEqual(r.rows.map(x=>x.external_id),['TEST-A']);});
 await check('anon cannot invoke writer',async()=>await as('anon',()=>assert.rejects(()=>call(res))));
 await check('anon cannot read raw request',async()=>await as('anon',()=>assert.rejects(()=>db.query('select request_payload from qoms_research'))));
 await check('collection publish',async()=>assert.equal((await as('service_role',()=>call(col))).status,'published'));
 await check('collection replay',async()=>assert.equal((await as('service_role',()=>call(col))).status,'duplicate'));
 await check('collection same-version conflict',async()=>assert.equal((await as('service_role',()=>call({...col,title:'changed'}))).status,'conflict'));
 await check('collection version update',async()=>assert.equal((await as('service_role',()=>call({...col,version:'2',changelog:'새 버전'}))).status,'updated'));
 await check('old version replay does not roll back current',async()=>{await as('service_role',()=>call(col));assert.equal((await db.query('select current_version from qoms_collections')).rows[0].current_version,'2');});
 await check('atomic rollback on version insert failure',async()=>{await db.exec("alter table qoms_collection_versions add constraint test_fail check(version <> 'FAIL')");await assert.rejects(()=>as('service_role',()=>call({...col,version:'FAIL'})));assert.equal((await db.query('select current_version from qoms_collections')).rows[0].current_version,'2');});
 await check('private collection version invisible after public update',async()=>{await as('service_role',()=>call({...col,version:'3',visibility:'internal'}));assert.equal((await as('anon',()=>db.query('select id from qoms_collections'))).rows.length,0);await as('service_role',()=>call({...col,version:'4',visibility:'public'}));const r=await as('anon',()=>db.query('select version from qoms_collection_versions order by version'));assert.deepEqual(r.rows.map(x=>x.version),['1.0.0','2','4']);});
 console.log('TOTAL '+passes+' PASS');
}finally{await db.close();}
