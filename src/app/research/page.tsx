import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const CATEGORIES = [
  { key: 'all', label: '전체' },
  { key: 'basketball', label: '농구' },
  { key: 'football', label: '축구' },
  { key: 'finance', label: '금융' },
  { key: 'science', label: '과학' },
  { key: 'general', label: '일반' },
];

export default async function ResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; category?: string | string[] }>;
}) {
  const params = await searchParams;
  const page = typeof params.page === "string" && /^\d{1,6}$/.test(params.page) ? Math.max(1,Number(params.page)) : 1;
  const category = CATEGORIES.some(c=>c.key===params.category) ? String(params.category) : 'all';
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('qoms_research')
    .select('id, title, category, author_name, summary, published_at', { count: 'exact' })
    .eq('visibility', 'public')
    .order('published_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to);

  if (category !== 'all') {
    query = query.eq('category', category);
  }

  const { data: reports, count, error } = await query;
  if (error) throw new Error("연구 목록을 불러올 수 없습니다.");
  const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-white text-black font-sans">
      <Header />
      <main className="max-w-screen-xl mx-auto px-4 md:px-8 pb-20">
        <div className="border-b-2 border-black pb-4 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black tracking-[0.3em] text-gray-400 uppercase">QOMS Research Archive</p>
            <h2 className="text-3xl font-black font-serif-kr mt-1">연구성과</h2>
          </div>
          <nav className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.key}
                href={`/research?category=${c.key}&page=1`}
                className={`px-3 py-1 text-xs font-bold border transition ${
                  category === c.key ? 'bg-black text-white border-black' : 'border-gray-300 text-gray-600 hover:border-black'
                }`}
              >
                {c.label}
              </Link>
            ))}
          </nav>
        </div>

        {!reports || reports.length === 0 ? (
          <div className="py-20 text-center text-gray-400 border border-dashed border-gray-200">
            게시된 공개 연구 보고서가 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-gray-200 border-b border-gray-200">
            {reports.map((item) => (
              <article key={item.id} className="py-6 group">
                <Link href={`/research/${item.id}`} className="block">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-gray-500 uppercase mb-2">
                    <span className="bg-black text-white px-2 py-0.5 text-[10px]">{item.category}</span>
                    <span>{item.author_name}</span>
                    <span className="text-gray-400">{new Date(item.published_at).toLocaleDateString('ko-KR')}</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold font-serif-kr group-hover:text-blue-700 transition mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2">{item.summary}</p>
                </Link>
              </article>
            ))}
          </div>
        )}

        {/* 페이지네이션 (페이지당 20건) */}
        <div className="flex justify-center items-center gap-6 mt-12 text-xs font-bold">
          {page > 1 ? (
            <Link
              href={`/research?category=${category}&page=${page - 1}`}
              className="px-4 py-2 border border-black hover:bg-black hover:text-white transition"
            >
              ← 이전 페이지
            </Link>
          ) : (
            <span className="px-4 py-2 border border-gray-200 text-gray-300">← 이전 페이지</span>
          )}
          <span className="tracking-widest">{page} / {totalPages}</span>
          {page < totalPages ? (
            <Link
              href={`/research?category=${category}&page=${page + 1}`}
              className="px-4 py-2 border border-black hover:bg-black hover:text-white transition"
            >
              다음 페이지 →
            </Link>
          ) : (
            <span className="px-4 py-2 border border-gray-200 text-gray-300">다음 페이지 →</span>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
