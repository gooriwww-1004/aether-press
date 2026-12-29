import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

const CATEGORIES = [
  { key: 'all', label: '전체' },
  { key: 'app', label: '앱·소프트웨어' },
  { key: 'webgame', label: '웹게임' },
  { key: 'art', label: '이미지·아트' },
  { key: 'video', label: '영상' },
  { key: 'music', label: '음악·앨범' },
];

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const category = CATEGORIES.some(c=>c.key===params.category) ? String(params.category) : 'all';
  const page = typeof params.page === 'string' && /^\d{1,6}$/.test(params.page) ? Math.max(1,Number(params.page)) : 1;

  let query = supabase
    .from('qoms_collections')
    .select('id,title,category,creator_name,description,thumbnail_url,current_version,launch_url,download_url,registered_at,updated_at,qoms_collection_versions(version,changelog,released_at)', {count:'exact'})
    .eq('visibility', 'public')
    .order('updated_at', { ascending: false })
    .order('id', { ascending: false })
    .order('released_at', {ascending:false, referencedTable:'qoms_collection_versions'})
    .range((page-1)*20,page*20-1);

  if (category !== 'all') {
    query = query.eq('category', category);
  }

  const { data: items, count, error } = await query;
  if(error) throw new Error("컬렉션 목록을 불러올 수 없습니다.");
  const totalPages=Math.max(1,Math.ceil((count||0)/20));

  return (
    <div className="min-h-screen bg-white text-black font-sans">
      <Header />
      <main className="max-w-screen-xl mx-auto px-4 md:px-8 pb-20">
        <div className="border-b-2 border-black pb-4 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black tracking-[0.3em] text-gray-400 uppercase">Queen of Millennium Session</p>
            <h2 className="text-3xl font-black font-serif-kr mt-1">QOMS 컬렉션</h2>
          </div>
          <nav className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.key}
                href={`/collection?category=${c.key}`}
                className={`px-3 py-1 text-xs font-bold border transition ${
                  category === c.key ? 'bg-black text-white border-black' : 'border-gray-300 text-gray-600 hover:border-black'
                }`}
              >
                {c.label}
              </Link>
            ))}
          </nav>
        </div>

        {!items || items.length === 0 ? (
          <div className="py-20 text-center text-gray-400 border border-dashed border-gray-200">
            등록된 공개 작품이 없습니다.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {items.map((item) => (
              <article key={item.id} className="border border-gray-200 flex flex-col justify-between bg-white">
                <div>
                  {item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt={item.title} className="w-full h-48 object-cover border-b border-gray-200" />
                  ) : (
                    <div className="w-full h-48 bg-gray-100 border-b border-gray-200 flex items-center justify-center text-[11px] font-bold text-gray-400 uppercase">
                      {item.category}
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex justify-between items-center text-[10px] font-bold uppercase mb-2">
                      <span className="bg-black text-white px-2 py-0.5">{item.category}</span>
                      <span className="text-gray-500">v{item.current_version}</span>
                    </div>
                    <h3 className="text-xl font-bold font-serif-kr mb-1">{item.title}</h3>
                    <p className="text-[11px] text-gray-500 font-bold mb-3">
                      {item.creator_name} · {new Date(item.registered_at).toLocaleDateString('ko-KR')}
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed mb-4">{item.description}</p>

                    {/* 버전 및 업데이트 이력 */}
                    {item.qoms_collection_versions?.length > 0 && (
                      <details className="text-xs border-t border-gray-100 pt-2">
                        <summary className="font-bold cursor-pointer text-gray-500 hover:text-black">
                          업데이트 이력 ({item.qoms_collection_versions.length})
                        </summary>
                        <ul className="mt-2 space-y-1 text-gray-600">
                          {item.qoms_collection_versions.map((v, idx: number) => (
                            <li key={idx}>
                              <span className="font-bold">v{v.version}</span>: {v.changelog}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0 flex gap-2">
                  {item.launch_url && (
                    <a
                      href={item.launch_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center py-2 bg-black text-white text-xs font-bold hover:bg-gray-800 transition"
                    >
                      실행·체험
                    </a>
                  )}
                  {item.download_url && (
                    <a
                      href={item.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center py-2 border border-black text-xs font-bold hover:bg-gray-100 transition"
                    >
                      다운로드
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      <nav className="flex justify-center gap-6 mt-12 text-sm">
          {page>1 && <Link href={`/collection?category=${category}&page=${page-1}`}>이전</Link>}
          <span>{page} / {totalPages}</span>
          {page<totalPages && <Link href={`/collection?category=${category}&page=${page+1}`}>다음</Link>}
        </nav>
      </main>
      <Footer />
    </div>
  );
}
