// Requires the test-only PGlite dependency and a previously built Next.js project.
import {PGlite} from '@electric-sql/pglite';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite(); const secret='local-build-only-xxxxxxxxxxxxxxxxxxxxxx';
const research={type:'research',external_id:'LOCAL-A',title:'LOCAL-RESEARCH-2026',category:'basketball',author_name:'YURI',summary:'local synthetic',body_markdown:'LOCAL BODY',analysis_table:{headers:['SCORE'],rows:[[42]]},chart_data:{title:'LOCAL CHART',items:[{label:'delta',value:-3}]},visibility:'public'};
const collection={type:'collection',external_id:'LOCAL-B',title:'LOCAL-COLLECTION-2026',category:'music',creator_name:'GEMINI',description:'local synthetic',version:'1',changelog:'first',visibility:'public'};
await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
await db.exec(await fs.readFile(new URL('../supabase/migrations/20261229_qoms.sql',import.meta.url),'utf8'));
const rows=async(sql,args=[]) => (await db.query(sql,args)).rows;
const rest=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'); const path=u.pathname.split('/').pop();
  let data=[];
  if(path==='qoms_publish_v1' && req.method==='POST'){
    assert.equal(req.headers.authorization,'Bearer local-build-only');
    let body=''; for await(const c of req)body+=c;
    data=(await rows('select public.qoms_publish_v1($1) as val',[JSON.stringify(JSON.parse(body).p)]))[0].val;
  } else if(path==='qoms_research'){
    const id=u.searchParams.get('id');
    data=await rows('select id,title,category,author_name,summary,body_markdown,analysis_table,chart_data,published_at from qoms_research where visibility=\'public\' '+(id?'and id=$1':'')+' order by published_at desc',id?[id.replace(/^eq\./,'')]:[]);
    if(req.headers.accept?.includes('vnd.pgrst.object'))data=data[0]??null;
  } else if(path==='qoms_collections'){
    data=await rows("select c.*, (select jsonb_agg(jsonb_build_object('version',v.version,'changelog',v.changelog,'released_at',v.released_at)) from qoms_collection_versions v where v.collection_id=c.id and v.visibility='public') as qoms_collection_versions from qoms_collections c where c.visibility='public'");
  }
  res.setHeader('Content-Type','application/json');
  if(Array.isArray(data)) res.setHeader('Content-Range',data.length?'0-'+(data.length-1)+'/'+data.length:'*/0');
  res.end(JSON.stringify(data));
 }catch(e){res.statusCode=500;res.end(JSON.stringify({error:'local test failed'})); console.error(e.message);}
});
await new Promise(r=>rest.listen(54329,'127.0.0.1',r));
const web=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','54330'],{env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:54329',NEXT_PUBLIC_SUPABASE_ANON_KEY:'local-build-only',SUPABASE_SERVICE_ROLE_KEY:'local-build-only',QOMS_PUBLISH_SECRET:secret,NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
web.stdout.on('data',b=>process.stdout.write(b));web.stderr.on('data',b=>process.stderr.write(b));
const base='http://127.0.0.1:54330';
async function send(p,auth=secret){return fetch(base+'/api/qoms/publish',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify(p)});}
async function get(path){let r=await fetch(base+path);assert.equal(r.status,200);return r.text();}
try{
 for(let i=0;i<40;i++){try{await fetch(base+'/api/qoms/publish');break;}catch{await new Promise(r=>setTimeout(r,250));}}
 assert.equal((await send(research,'wrong')).status,401);console.log('PASS HTTP auth rejection');
 assert.equal((await send({...research,visibility:undefined})).status,400);console.log('PASS HTTP visibility required');
 let a=await send(research);assert.equal(a.status,201);let receipt=await a.json();console.log('PASS HTTP research publish');
 assert.equal((await send(research)).status,409);console.log('PASS HTTP duplicate');
 assert.equal((await send(collection)).status,201);console.log('PASS HTTP collection publish');
 assert.equal((await send({...research,external_id:'LOCAL-INTERNAL',title:'INTERNAL-ONLY',visibility:'internal'})).status,201);
 let list=await get('/research');assert.ok(list.includes(research.title));assert.ok(!list.includes('INTERNAL-ONLY'));console.log('PASS research list + private exclusion');
 let detail=await get('/research/'+receipt.id);for(let s of ['LOCAL BODY','LOCAL CHART','SCORE'])assert.ok(detail.includes(s));console.log('PASS detail table + chart HTML');
 let c=await get('/collection');assert.ok(c.includes(collection.title));assert.ok(c.includes('음악·앨범'));console.log('PASS collection HTML');
 console.log('TOTAL 8 PASS (mock PostgREST + real isolated PostgreSQL + production Next.js)');
}finally{web.kill();rest.close();await db.close();}
