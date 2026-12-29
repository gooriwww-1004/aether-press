-- Additive migration. Run once in the target SQL Editor. No changes to existing posts.
begin;
create table public.qoms_research (
 id uuid primary key default gen_random_uuid(), external_id text unique not null,
 title text not null, category text not null check(category in ('basketball','football','finance','science','general')),
 author_name text not null, summary text not null, body_markdown text not null,
 analysis_table jsonb, chart_data jsonb, visibility text not null default 'internal' check(visibility in ('public','internal')),
 published_at timestamptz not null default now(), created_at timestamptz not null default now(),
 request_payload jsonb not null
);
create index qoms_research_public_idx on public.qoms_research(visibility,published_at desc,id);
create table public.qoms_collections (
 id uuid primary key default gen_random_uuid(), external_id text unique not null,
 title text not null, category text not null check(category in ('app','webgame','art','video','music')),
 creator_name text not null, description text not null, thumbnail_url text,
 current_version text not null, launch_url text, download_url text,
 visibility text not null default 'internal' check(visibility in ('public','internal')),
 registered_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index qoms_collections_public_idx on public.qoms_collections(visibility,updated_at desc,id);
create table public.qoms_collection_versions (
 id uuid primary key default gen_random_uuid(), collection_id uuid not null references public.qoms_collections(id),
 version text not null, changelog text not null, visibility text not null check(visibility in ('public','internal')),
 released_at timestamptz not null default now(), request_payload jsonb not null,
 unique(collection_id,version)
);
alter table public.qoms_research enable row level security;
alter table public.qoms_collections enable row level security;
alter table public.qoms_collection_versions enable row level security;
revoke all on public.qoms_research,public.qoms_collections,public.qoms_collection_versions from public,anon,authenticated;
grant select (id,external_id,title,category,author_name,summary,body_markdown,analysis_table,chart_data,visibility,published_at,created_at)
 on public.qoms_research to anon,authenticated;
grant select on public.qoms_collections to anon,authenticated;
grant select (id,collection_id,version,changelog,visibility,released_at) on public.qoms_collection_versions to anon,authenticated;
grant select,insert,update on public.qoms_research,public.qoms_collections,public.qoms_collection_versions to service_role;
create policy qoms_research_public on public.qoms_research for select to anon,authenticated using(visibility='public');
create policy qoms_collection_public on public.qoms_collections for select to anon,authenticated using(visibility='public');
create policy qoms_version_public on public.qoms_collection_versions for select to anon,authenticated using (
 visibility='public' and exists(select 1 from public.qoms_collections c where c.id=collection_id and c.visibility='public')
);

-- Transactional, service-role-only write contract. Serialize retries for each identity.
create function public.qoms_publish_v1(p jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 kind text := p->>'type'; eid text := p->>'external_id'; vis text := coalesce(p->>'visibility','internal');
 rid uuid; cid uuid; old_payload jsonb; existing boolean;
begin
 if kind is null or kind not in ('research','collection') or eid is null or eid='' or vis not in ('public','internal') then
   raise exception 'invalid payload';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(kind || ':' || eid,0));
 if kind='research' then
   select id,request_payload into rid,old_payload from public.qoms_research where external_id=eid;
   if found then
     return jsonb_build_object('status',case when old_payload=p then 'duplicate' else 'conflict' end,'type',kind,'id',rid);
   end if;
   insert into public.qoms_research(external_id,title,category,author_name,summary,body_markdown,analysis_table,chart_data,visibility,published_at,request_payload)
   values(eid,p->>'title',p->>'category',p->>'author_name',p->>'summary',p->>'body_markdown',
       nullif(p->'analysis_table','null'::jsonb),nullif(p->'chart_data','null'::jsonb),vis,
       coalesce((p->>'published_at')::timestamptz,now()),p) returning id into rid;
   return jsonb_build_object('status','published','type',kind,'id',rid);
 end if;

 select id into cid from public.qoms_collections where external_id=eid;
 existing := found;
 if existing then
   select request_payload into old_payload from public.qoms_collection_versions where collection_id=cid and version=p->>'version';
   if found then
     return jsonb_build_object('status',case when old_payload=p then 'duplicate' else 'conflict' end,'type',kind,'id',cid,'version',p->>'version');
   end if;
   update public.qoms_collections set title=p->>'title',category=p->>'category',creator_name=p->>'creator_name',
    description=p->>'description',thumbnail_url=p->>'thumbnail_url',current_version=p->>'version',
    launch_url=p->>'launch_url',download_url=p->>'download_url',visibility=vis,updated_at=now() where id=cid;
 else
   insert into public.qoms_collections(external_id,title,category,creator_name,description,thumbnail_url,current_version,launch_url,download_url,visibility)
   values(eid,p->>'title',p->>'category',p->>'creator_name',p->>'description',p->>'thumbnail_url',p->>'version',p->>'launch_url',p->>'download_url',vis)
   returning id into cid;
 end if;
 insert into public.qoms_collection_versions(collection_id,version,changelog,visibility,request_payload)
 values(cid,p->>'version',p->>'changelog',vis,p);
 return jsonb_build_object('status',case when existing then 'updated' else 'published' end,'type',kind,'id',cid,'version',p->>'version');
end;
$$;
revoke all on function public.qoms_publish_v1(jsonb) from public,anon,authenticated;
grant execute on function public.qoms_publish_v1(jsonb) to service_role;
commit;
