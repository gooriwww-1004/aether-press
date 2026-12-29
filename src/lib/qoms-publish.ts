import { timingSafeEqual } from 'node:crypto';

type Data = Record<string, unknown>;
const RESEARCH = ['basketball','football','finance','science','general'];
const COLLECTION = ['app','webgame','art','video','music'];
const isObject = (x: unknown): x is Data => !!x && typeof x === 'object' && !Array.isArray(x);
function str(x: unknown, name: string, max: number) {
  if (typeof x !== 'string' || !x.trim() || x.length > max) throw new Error('Invalid ' + name);
  return x.trim();
}
function url(x: unknown, name: string) {
  if (x == null || x === '') return null;
  const s = str(x,name,2048);
  let u: URL;
  try { u = new URL(s); } catch { throw new Error('Invalid ' + name); }
  if (u.protocol !== 'https:' || u.username || u.password) throw new Error('HTTPS URL required: ' + name);
  return s;
}
export function authorized(header: string | null, secret: string | undefined) {
  if (!secret || secret.length < 32 || !header) return false;
  const a = Buffer.from(header), b = Buffer.from('Bearer '+secret);
  return a.length === b.length && timingSafeEqual(a,b);
}
export function normalizePayload(input: unknown): Data {
  if (!isObject(input)) throw new Error('Invalid JSON object');
  const type = input.type;
  if (type !== 'research' && type !== 'collection') throw new Error('Invalid type');
  const external_id = str(input.external_id,'external_id',128);
  if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(external_id)) throw new Error('Invalid external_id');
  const visibility = input.visibility;
  if (visibility !== 'public' && visibility !== 'internal') throw new Error('Explicit visibility required');
  const category = str(input.category,'category',32);
  if (!(type === 'research' ? RESEARCH : COLLECTION).includes(category)) throw new Error('Invalid category');
  const common = {type,external_id,title:str(input.title,'title',240),category,visibility};
  if (type === 'collection') {
    return {...common,creator_name:str(input.creator_name,'creator_name',160),description:str(input.description,'description',16000),
      version:str(input.version,'version',64),changelog:str(input.changelog,'changelog',4000),
      thumbnail_url:url(input.thumbnail_url,'thumbnail_url'),launch_url:url(input.launch_url,'launch_url'),download_url:url(input.download_url,'download_url')};
  }
  let analysis_table = null, chart_data = null, published_at = null;
  if (input.analysis_table != null) {
    const t = input.analysis_table;
    if (!isObject(t) || !Array.isArray(t.headers) || !t.headers.length || t.headers.length > 20 || !Array.isArray(t.rows) || t.rows.length > 200) throw new Error('Invalid analysis_table');
    const headers = t.headers.map(x => str(x,'table header',120));
    const rows = t.rows.map(row => {
      if (!Array.isArray(row) || row.length !== headers.length) throw new Error('Invalid table row');
      return row.map(cell => {
        if ((typeof cell !== 'string' && typeof cell !== 'number') || String(cell).length > 512 || (typeof cell === 'number' && !Number.isFinite(cell))) throw new Error('Invalid table cell');
        return String(cell);
      });
    });
    analysis_table={headers,rows};
  }
  if (input.chart_data != null) {
    const c=input.chart_data;
    if (!isObject(c) || !Array.isArray(c.items) || !c.items.length || c.items.length>100) throw new Error('Invalid chart_data');
    chart_data={title:str(c.title,'chart title',160),unit: typeof c.unit === 'string' ? c.unit.slice(0,40) : '',items:c.items.map(i=>{
      if (!isObject(i) || typeof i.value !== 'number' || !Number.isFinite(i.value) || Math.abs(i.value)>1e12) throw new Error('Invalid chart value');
      return {label:str(i.label,'chart label',100),value:i.value};
    })};
  }
  if (input.published_at != null) {
    const val=str(input.published_at,'published_at',50);
    if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(val) || !Number.isFinite(Date.parse(val))) throw new Error('Invalid published_at');
    published_at=new Date(val).toISOString();
  }
  return {...common,author_name:str(input.author_name,'author_name',160),summary:str(input.summary,'summary',2000),
    body_markdown:str(input.body_markdown,'body_markdown',120000),analysis_table,chart_data,published_at};
}
