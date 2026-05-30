// src/app/api/cron/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { fetchRSSFeeds } from '@/lib/rss';
import { generateNovel, generateLifestyle, summarizeNews, getTodayThemes } from '@/lib/agents';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const today = new Date().toISOString().split('T')[0];
  const results = { date: today, news: 0, creative: 0, skipped: 0, errors: [] as string[] };

  // STEP 1: RSS 뉴스
  try {
    const rssItems = await fetchRSSFeeds();
    for (const item of rssItems) {
      try {
        const { data: existing } = await supabaseAdmin
          .from('posts').select('id').eq('external_url', item.link).maybeSingle();
        if (existing) { results.skipped++; continue; }

        const { title, summary } = await summarizeNews(item.title, item.description, item.source);

        const { error } = await supabaseAdmin.from('posts').insert({
          content_type:   'external_link',
          title,
          summary,
          source_name:    item.source,
          external_url:   item.link,
          image_url:      item.imageUrl || null, // ✅ OG 이미지 저장
          published_date: today,
          is_published:   true,
        });

        if (error) {
          if (error.code === '23505') { results.skipped++; continue; }
          throw error;
        }
        results.news++;
        await sleep(200);
      } catch (err: any) {
        results.errors.push(`RSS[${item.source}]: ${err.message}`);
      }
    }
  } catch (err: any) {
    results.errors.push(`RSS failed: ${err.message}`);
  }

  // STEP 2: AI 창작물
  try {
    const { sf: sfTheme, life: lifeTheme } = getTodayThemes();

    const novel = await generateNovel(sfTheme);
    const { error: e1 } = await supabaseAdmin.from('posts').insert({ ...novel, published_date: today, is_published: true });
    if (e1) results.errors.push(`Novel insert: ${e1.message}`);
    else results.creative++;

    await sleep(300);

    const lifestyle = await generateLifestyle(lifeTheme);
    const { error: e2 } = await supabaseAdmin.from('posts').insert({ ...lifestyle, published_date: today, is_published: true });
    if (e2) results.errors.push(`Lifestyle insert: ${e2.message}`);
    else results.creative++;

  } catch (err: any) {
    results.errors.push(`AI failed: ${err.message}`);
  }

  // STEP 3: 30일 초과 정리
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    await supabaseAdmin.from('posts').delete()
      .eq('content_type', 'external_link')
      .lt('created_at', cutoff.toISOString());
  } catch (err: any) {
    console.warn('[Cron] Cleanup failed:', err.message);
  }

  return NextResponse.json({ success: true, ...results });
}

export async function POST(req: NextRequest) { return GET(req); }

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}