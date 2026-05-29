// src/app/page.tsx
import React from 'react';
import Header from '@/components/Header';
import NovelSection from '@/components/NovelSection';
import Footer from '@/components/Footer';
import AdBanner from '@/components/AdBanner';
import MediaSection from '@/components/MediaSection';
import ProductSection from '@/components/ProductSection';
import SportsSection from '@/components/SportsSection';
import { createClient } from '@supabase/supabase-js';
import { fetchPlaylistVideos } from '@/lib/youtube';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const revalidate = 3600;

export default async function Home() {
  // ── 뉴스 (is_published = true) ──────────────────
  const { data: newsPosts } = await supabase
    .from('posts')
    .select('id, title, summary, source_name, external_url, image_url')
    .eq('content_type', 'external_link')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(6);

  // ── 연재소설 (is_published = true) ──────────────
  const { data: aiPosts } = await supabase
    .from('posts')
    .select('id, title, content, author_name, category, published_date')
    .eq('content_type', 'ai_created')
    .eq('is_published', true)
    .order('scheduled_at', { ascending: false })
    .limit(4);

  // ── 광고 ─────────────────────────────────────────
  const { data: adPosts } = await supabase
    .from('posts')
    .select('title, summary, ad_link_url, ad_sponsor')
    .eq('content_type', 'ad')
    .limit(5);

  // ── 상품 ─────────────────────────────────────────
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

        {/* 뉴스 */}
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
            <EmptyState message="오늘의 AI 뉴스를 수집 중입니다. 잠시 후 새로고침 해주세요." />
          )}
        </section>

        <AdBanner ads={ads} variant="horizontal" />
        <SportsSection />
        <MediaSection videos={videos} />
        <NovelSection data={aiPosts} />
        <AdBanner ads={ads} variant="horizontal" />
        <ProductSection products={products} />

      </main>
      <Footer />
    </div>
  );
}

// ── 뉴스 카드 ────────────────────────────────────────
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
