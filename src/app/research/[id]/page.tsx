import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function ResearchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data: report, error } = await supabase
    .from('qoms_research')
    .select('id,title,category,author_name,summary,body_markdown,analysis_table,chart_data,published_at')
    .eq('id', id)
    .eq('visibility', 'public')
    .maybeSingle();

  if (error) throw new Error("연구 자료를 불러올 수 없습니다.");
  if (!report) notFound();

  const chartItems: { label: string; value: number }[] = report.chart_data?.items || [];
  const maxVal = chartItems.length > 0 ? Math.max(...chartItems.map((i) => Math.abs(Number(i.value) || 0)), 1) : 1;

  return (
    <div className="min-h-screen bg-white text-black font-sans">
      <Header />
      <main className="max-w-3xl mx-auto px-4 md:px-8 pb-20">
        <Link href="/research" className="text-xs font-bold underline mb-6 inline-block">
          ← 연구성과 목록으로
        </Link>

        <div className="border-b-2 border-black pb-6 mb-8">
          <div className="flex flex-wrap gap-3 text-xs font-bold text-gray-500 uppercase mb-3">
            <span className="bg-black text-white px-2 py-0.5">{report.category}</span>
            <span>작성자: {report.author_name}</span>
            <span>{new Date(report.published_at).toLocaleDateString('ko-KR')}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-serif-kr leading-tight mb-4">
            {report.title}
          </h1>
          <p className="text-base text-gray-600 bg-gray-50 p-4 border-l-4 border-black">
            {report.summary}
          </p>
        </div>

        {/* 상세 본문 */}
        <article className="font-serif-kr text-lg leading-relaxed whitespace-pre-wrap mb-12 text-gray-900">
          {report.body_markdown}
        </article>

        {/* 분석표 */}
        {report.analysis_table?.headers && report.analysis_table?.rows && (
          <section className="mb-12">
            <h2 className="text-sm font-black tracking-widest uppercase border-b border-black pb-2 mb-4">
              Analysis Table
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border border-gray-300">
                <thead className="bg-gray-100">
                  <tr>
                    {report.analysis_table.headers.map((h: string, idx: number) => (
                      <th key={idx} className="border border-gray-300 px-3 py-2 text-left font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.analysis_table.rows.map((row: string[], rIdx: number) => (
                    <tr key={rIdx} className="even:bg-gray-50">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="border border-gray-300 px-3 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 그래프 출력 (반응형 바 차트) */}
        {chartItems.length > 0 && (
          <section className="mb-12 border border-gray-200 p-6 bg-gray-50">
            <h2 className="text-sm font-black tracking-widest uppercase mb-4">
              {report.chart_data?.title || 'Data Chart'}
            </h2>
            <p className="text-xs text-gray-600 mb-3">막대 길이는 절댓값이며 빨간색은 음수입니다.</p>
            <div className="space-y-3">
              {chartItems.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>{item.label}</span>
                    <span>
                      {item.value}
                      {report.chart_data?.unit || ''}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 h-4">
                    <div
                      className={item.value < 0 ? "bg-red-700 h-4" : "bg-black h-4"}
                      style={{ width: `${Math.min(100, (Math.abs(Number(item.value)) / maxVal) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
