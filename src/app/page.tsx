// src/app/page.tsx
import React from 'react';
import Header from '@/components/Header';
import NovelSection from '@/components/NovelSection';
import Footer from '@/components/Footer';
import AdBanner from '@/components/AdBanner';
import MediaSection from '@/components/MediaSection';
import ProductSection from '@/components/ProductSection';
import { createClient } from '@supabase/supabase-js';
import { fetchPlaylistVideos } from '@/lib/youtube';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const revalidate = 3600;

// ── 스포츠 허브 URL ──────────────────────────────────
const SPORTS_HUB_URL  = 'https://millennium-sports.vercel.app';
const BASEBALL_URL    = 'https://millennium-sports-qbty.vercel.app';
const SOCCER_URL      = 'https://millennium-sports-soccer-sim.vercel.app';

export default async function Home() {
  const { data: newsPosts } = await supabase
    .from('posts')
    .select('id, title, summary, source_name, external_url, image_url')
    .eq('content_type', 'external_link')
    .order('created_at', { ascending: false })
    .limit(6);

  const { data: aiPosts } = await supabase
    .from('posts')
    .select('id, title, content, author_name, category')
    .eq('content_type', 'ai_created')
    .order('created_at', { ascending: false })
    .limit(4);

  const { data: adPosts } = await supabase
    .from('posts')
    .select('title, summary, ad_link_url, ad_sponsor')
    .eq('content_type', 'ad')
    .limit(5);

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  const videos = await fetchPlaylistVideos();

  const ads = adPosts?.map((a) => ({
    title:   a.title,
    summary: a.summary,
    link:    a.ad_link_url ?? '#',
    sponsor: a.ad_sponsor ?? 'Aether Press',
  }));

  return (
    <div className="flex flex-col items-center min-h-screen bg-white">
      <Header />
      <main className="w-full max-w-screen-xl px-4 md:px-8">

        {/* 뉴스 - 2컬럼 */}
        <section id="news" className="mb-12">
          <h2 className="text-2xl font-black mb-8 border-b-2 border-black pb-2 inline-block tracking-tight">
            LATEST NEWS
          </h2>
          {newsPosts && newsPosts.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6">
              {newsPosts.map((post) => (
                <NewsCard
                  key={post.id}
                  source={post.source_name}
                  title={post.title}
                  summary={post.summary}
                  url={post.external_url}
                  imageUrl={post.image_url}
                />
              ))}
            </div>
          ) : (
            <EmptyState message="오늘의 뉴스를 수집 중입니다. 잠시 후 새로고침 해주세요." />
          )}
        </section>

        <AdBanner ads={ads} variant="horizontal" />

        {/* ── 스포츠 분석 섹션 ───────────────────────── */}
        <section id="sports" className="mb-12">
          <h2 className="text-2xl font-black mb-8 border-b-2 border-black pb-2 inline-block tracking-tight">
            SPORTS ANALYZER
          </h2>

          {/* 메인 허브 배너 */}
          <a
            href={SPORTS_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group block mb-6 overflow-hidden border border-gray-100 hover:border-gray-300 hover:shadow-lg transition-all duration-300"
          >
            <div
              className="relative flex flex-col md:flex-row items-center justify-between px-8 py-10 gap-6"
              style={{ background: 'linear-gradient(135deg, #08090f 0%, #181d2a 100%)' }}
            >
              {/* 배경 장식 */}
              <div style={{
                position: 'absolute', right: -60, top: -60,
                width: 300, height: 300, borderRadius: '50%',
                background: 'rgba(59,130,246,0.08)',
                pointerEvents: 'none'
              }}/>

              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span style={{
                    fontSize: 10, letterSpacing: '3px', fontWeight: 700,
                    color: '#3b82f6', textTransform: 'uppercase',
                    fontFamily: 'monospace'
                  }}>
                    MILLENNIUM SESSION
                  </span>
                </div>
                <h3 style={{
                  fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px',
                  color: '#f1f5f9', lineHeight: 1.1, marginBottom: 8
                }}>
                  🏆 Sports Analyzer Hub
                </h3>
                <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>
                  KBO · MLB · K리그 · EPL 실시간 배당 분석<br/>
                  포아송 & 음이항분포 5,000회 시뮬레이션 · EV 등급
                </p>
              </div>

              <div style={{
                flexShrink: 0,
                padding: '12px 28px',
                background: '#3b82f6',
                color: '#fff',
                borderRadius: 10,
                fontSize: 13, fontWeight: 700,
                letterSpacing: '0.5px',
                transition: 'transform 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.05)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}>
                허브 바로가기 →
              </div>
            </div>
          </a>

          {/* 야구 + 축구 카드 2열 */}
          <div className="grid md:grid-cols-2 gap-4">
            <SportCard
              href={BASEBALL_URL}
              icon="⚾"
              title="Baseball Analyzer"
              subtitle="KBO · MLB · NPB"
              desc="음이항분포 시뮬레이션 · 투수 ERA · 구장 특성 · 최근 3경기 폼"
              accent="#3b82f6"
              tag="KBO 실시간 배당 지원"
            />
            <SportCard
              href={SOCCER_URL}
              icon="⚽"
              title="Soccer Analyzer"
              subtitle="K리그 · EPL · 라리가 · 챔스"
              desc="포아송 시뮬레이션 · xG 계산 · EV 등급 · 결장 가중치"
              accent="#059669"
              tag="유럽 리그 배당 지원"
            />
          </div>
        </section>
        {/* ── 스포츠 섹션 끝 ─────────────────────────── */}

        <MediaSection videos={videos} />
        <NovelSection data={aiPosts} />
        <AdBanner ads={ads} variant="horizontal" />
        <ProductSection products={products} />

      </main>
      <Footer />
    </div>
  );
}

// ── 스포츠 개별 카드 ─────────────────────────────────
const SportCard = ({
  href, icon, title, subtitle, desc, accent, tag
}: {
  href: string; icon: string; title: string; subtitle: string;
  desc: string; accent: string; tag: string;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="group block border border-gray-100 hover:border-gray-300 hover:shadow-md transition-all duration-200 overflow-hidden"
  >
    <div className="p-6" style={{ background: 'linear-gradient(135deg, #08090f 0%, #181d2a 100%)' }}>
      <div className="flex items-start justify-between mb-4">
        <span style={{ fontSize: 36 }}>{icon}</span>
        <span style={{
          fontSize: 9, letterSpacing: '1.5px', fontWeight: 700,
          color: accent, textTransform: 'uppercase', fontFamily: 'monospace',
          background: `${accent}20`, padding: '3px 8px', borderRadius: 5,
          border: `1px solid ${accent}40`
        }}>
          {tag}
        </span>
      </div>
      <h4 style={{
        fontSize: 18, fontWeight: 900, color: '#f1f5f9',
        letterSpacing: '-0.3px', marginBottom: 3
      }}>{title}</h4>
      <p style={{
        fontSize: 11, color: accent, fontFamily: 'monospace',
        marginBottom: 10, letterSpacing: '0.5px'
      }}>{subtitle}</p>
      <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6 }}>{desc}</p>
      <div style={{
        marginTop: 16, paddingTop: 12,
        borderTop: '1px solid rgba(255,255,255,0.06)',
        fontSize: 10, color: accent, fontFamily: 'monospace',
        fontWeight: 700, letterSpacing: '1px',
        textTransform: 'uppercase'
      }}>
        분석 시작 →
      </div>
    </div>
  </a>
);

// ── 기존 컴포넌트 유지 ───────────────────────────────
const NewsCard = ({
  source, title, summary, url, imageUrl,
}: {
  source: string; title: string; summary: string; url: string; imageUrl?: string;
}) => {
  let hostname = '#';
  try { hostname = new URL(url).hostname; } catch {}
  const favicon = `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
       className="group flex flex-col border border-gray-100 hover:border-gray-300 transition-all duration-200 overflow-hidden bg-white hover:shadow-md">
      {imageUrl ? (
        <div className="relative overflow-hidden bg-gray-100" style={{ paddingBottom: '52%' }}>
          <img src={imageUrl} alt={title}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }}
          />
        </div>
      ) : (
        <div className="bg-gray-50 flex items-center justify-center" style={{ height: 140 }}>
          <img src={favicon} alt="" width={32} height={32} className="opacity-20" />
        </div>
      )}
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center gap-2 mb-3">
          <img src={favicon} alt="" width={12} height={12} className="grayscale opacity-50" />
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{source}</span>
        </div>
        <h3 className="text-base font-black mb-3 group-hover:text-blue-600 transition-colors leading-snug tracking-tight line-clamp-2">
          {title}
        </h3>
        <p className="text-gray-500 text-sm font-light leading-relaxed line-clamp-4 flex-1">{summary}</p>
        <div className="mt-4 pt-3 border-t border-gray-50">
          <span className="text-[10px] font-black tracking-widest uppercase text-gray-300 group-hover:text-blue-500 transition-colors">
            원문 읽기 →
          </span>
        </div>
      </div>
    </a>
  );
};

const EmptyState = ({ message }: { message: string }) => (
  <div className="border border-dashed border-gray-200 rounded py-12 text-center">
    <p className="text-gray-400 text-sm font-light">{message}</p>
  </div>
);