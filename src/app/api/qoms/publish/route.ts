import { createClient } from '@supabase/supabase-js';
import { authorized, normalizePayload } from '@/lib/qoms-publish';
export const runtime = 'nodejs';
const MAX_BYTES=256*1024;
export async function POST(req: Request) {
  if (!authorized(req.headers.get('authorization'),process.env.QOMS_PUBLISH_SECRET)) return Response.json({error:'Unauthorized'},{status:401});
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return Response.json({error:'JSON required'},{status:415});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return Response.json({error:'Publisher unavailable'},{status:503});
  let payload;
  try {
    const reader=req.body?.getReader();
    if (!reader) return Response.json({error:'JSON required'},{status:400});
    const chunks: Uint8Array[]=[]; let n=0;
    while (true) {
      const {value,done}=await reader.read();
      if (done) break;
      n+=value.byteLength;
      if (n>MAX_BYTES){ await reader.cancel();return Response.json({error:'Payload too large'},{status:413}); }
      chunks.push(value);
    }
    payload=normalizePayload(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  } catch (e) { return Response.json({error:e instanceof SyntaxError?'Invalid JSON':e instanceof Error?e.message:'Invalid payload'},{status:400}); }
  try {
    const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await db.rpc('qoms_publish_v1',{p:payload});
    if(error || !data?.id) return Response.json({error:'Database write failed'},{status:502});
    const status=data.status;
    if (!['published','updated','duplicate','conflict'].includes(status)) return Response.json({error:'Invalid receipt'},{status:502});
    return Response.json(data,{status:status==='published'?201:status==='updated'?200:409});
  } catch { return Response.json({error:'Database unavailable'},{status:502}); }
}
