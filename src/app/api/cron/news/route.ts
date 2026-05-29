// src/app/api/cron/news/route.ts
// Vercel Cron Job: 매일 08:00 KST (23:00 UTC 전날) 실행
// AI 기술 뉴스 RSS 피드에서 최신 3개 수집 → Supabase posts 저장

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ── AI/기술 전문 RSS 피드 ──────────────────────────
const RSS_FEEDS = [
  {
    url: 'https://feeds.feedburner.com/venturebeat/SZYF',
    source: 'VentureBeat AI',
  },
  {
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    source: 'TechCrunch AI',
  },
  {
    url: 'https://www.technologyreview.com/feed/',
    source: 'MIT Tech Review',
  },
  {
    url: 'https://news.google.com/rss/search?q=AI+인공지능+기술&hl=ko&gl=KR&ceid=KR:ko',
    source: '구글뉴스 AI',
  },
  {
    url: 'https://rss.etnews.com/Section901.xml',
    source: '전자신문',
  },
];

// ── XML 파싱 (fetch 기반, 외부 라이브러리 불필요) ──
function parseRSS(xml: string): Array<{ title: string; link: string; summary: string; image?: string }> {
  const items: Array<{ title: string; link: string; summary: string; image?: string }> = [];

  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
  for (const match of itemMatches) {
    const block = match[1];

    const title   = block.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1]
                 ?? block.match(/<title>(.*?)<\/title>/)?.[1]
                 ?? '';
    const link    = block.match(/<link>(.*?)<\/link>/)?.[1]
                 ?? block.match(/<guid[^>]*>(https?:\/\/[^<]+)<\/guid>/)?.[1]
                 ?? '';
    const desc    = block.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/)?.[1]
                 ?? block.match(/<description>([\s\S]*?)<\/description>/)?.[1]
                 ?? '';

    // 이미지 추출 (og 또는 media:content)
    const image   = block.match(/<media:content[^>]+url="([^"]+)"/)?.[1]
                 ?? block.match(/<enclosure[^>]+url="([^"]+)"/)?.[1];

    // HTML 태그 제거 & 요약 150자
    const summary = desc.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').trim().slice(0, 200);

    if (title && link) {
      items.push({ title: title.trim(), link: link.trim(), summary, image });
    }
    if (items.length >= 3) break;
  }
  return items;
}

// ── 중복 체크 ──────────────────────────────────────
async function isDuplicate(url: string): Promise<boolean> {
  const { data } = await supabase
    .from('posts')
    .select('id')
    .eq('external_url', url)
    .maybeSingle();
  return !!data;
}

export async function GET(request: Request) {
  // Cron 인증
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const saved: string[] = [];
  const errors: string[] = [];

  for (const feed of RSS_FEEDS) {
    if (saved.length >= 3) break; // 하루 3개 목표

    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AetherPress/1.0)' },
        next: { revalidate: 0 },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const xml   = await res.text();
      const items = parseRSS(xml);

      for (const item of items) {
        if (saved.length >= 3) break;
        if (await isDuplicate(item.link)) continue;

        const { error } = await supabase.from('posts').insert({
          content_type:  'external_link',
          title:         item.title,
          summary:       item.summary || '내용 없음',
          source_name:   feed.source,
          external_url:  item.link,
          image_url:     item.image ?? null,
          is_published:  true,
          published_date: new Date().toISOString().split('T')[0],
        });

        if (error) {
          errors.push(`${feed.source}: ${error.message}`);
        } else {
          saved.push(item.title);
        }
      }
    } catch (err: any) {
      errors.push(`${feed.source}: ${err.message}`);
    }
  }

  return NextResponse.json({ saved: saved.length, titles: saved, errors });
}
