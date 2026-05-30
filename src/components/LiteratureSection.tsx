'use client';

// src/components/LiteratureSection.tsx
import React, { useState, useEffect, useCallback } from 'react';

interface Episode {
  ep: number;
  title: string;
  content: string;
  preview: string;
  keywords: string[];
  image?: string | null;
}

interface SeriesMeta {
  id: string;
  title: string;
  original: string;
  genre: string;
  author_ai: string;
  total_episodes: number;
  description: string;
  cover_images: string[];
  rating: string;
  tags: string[];
}

interface SeriesData {
  series: SeriesMeta;
  episodes: Episode[];
}

// ── 커버 이미지 슬라이더 ─────────────────────────────
const CoverSlider = ({ images, title }: { images: string[]; title: string }) => {
  const [idx, setIdx] = useState(0);

  const validImages = images?.filter(Boolean) ?? [];
  if (validImages.length === 0) return (
    <div className="w-full h-full flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }}>
      <span style={{ fontSize: 48 }}>📚</span>
    </div>
  );

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ aspectRatio: '9/16' }}>
      {validImages.map((src, i) => (
        <img key={i} src={`/json/${src}`} alt={`${title} 커버 ${i + 1}`}
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
          style={{ opacity: i === idx ? 1 : 0 }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      ))}
      {validImages.length > 1 && (
        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
          {validImages.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)}
              className="transition-all duration-200"
              style={{
                width: i === idx ? 20 : 6, height: 6,
                borderRadius: 3,
                background: i === idx ? '#fff' : 'rgba(255,255,255,0.4)',
                border: 'none', cursor: 'pointer', padding: 0,
              }} />
          ))}
        </div>
      )}
      {validImages.length > 1 && (
        <>
          <button onClick={() => setIdx(p => (p - 1 + validImages.length) % validImages.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10"
            style={{ background: 'rgba(0,0,0,0.4)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', fontSize: 12 }}>
            ‹
          </button>
          <button onClick={() => setIdx(p => (p + 1) % validImages.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10"
            style={{ background: 'rgba(0,0,0,0.4)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', fontSize: 12 }}>
            ›
          </button>
        </>
      )}
    </div>
  );
};

// ── 전체화면 뷰어 ────────────────────────────────────
const FullscreenViewer = ({
  series, episodes, initialEp, onClose
}: {
  series: SeriesMeta;
  episodes: Episode[];
  initialEp: number;
  onClose: () => void;
}) => {
  const [currentEp, setCurrentEp] = useState(initialEp);
  const [showList, setShowList] = useState(false);
  const ep = episodes.find(e => e.ep === currentEp) ?? episodes[0];

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowRight' && currentEp < episodes.length) setCurrentEp(p => p + 1);
    if (e.key === 'ArrowLeft' && currentEp > 1) setCurrentEp(p => p - 1);
  }, [currentEp, episodes.length, onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  return (
    <div className="fixed inset-0 z-50 flex"
      style={{ background: '#080c14' }}>

      {/* 사이드바 — 회차 목록 */}
      <div className="transition-all duration-300 overflow-hidden flex-shrink-0"
        style={{ width: showList ? 260 : 0, background: '#0d1117', borderRight: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ width: 260, padding: '20px 16px', height: '100%', overflowY: 'auto' }}>
          <p style={{ fontSize: 10, color: '#64748b', letterSpacing: '2px', fontFamily: 'monospace', marginBottom: 12 }}>
            전체 {episodes.length}화
          </p>
          {episodes.map(e => (
            <button key={e.ep} onClick={() => { setCurrentEp(e.ep); setShowList(false); }}
              className="w-full text-left transition-all duration-150"
              style={{
                padding: '10px 12px', marginBottom: 2,
                background: e.ep === currentEp ? 'rgba(59,130,246,0.15)' : 'transparent',
                border: e.ep === currentEp ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
                borderRadius: 6, cursor: 'pointer',
              }}>
              <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace', display: 'block' }}>
                EP.{String(e.ep).padStart(2, '0')}
              </span>
              <span style={{ fontSize: 13, color: e.ep === currentEp ? '#e2e8f0' : '#94a3b8', lineHeight: 1.3 }}>
                {e.title.replace(/^제\d+화:\s*/, '')}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 상단 바 */}
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowList(p => !p)}
              style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: '#94a3b8', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
              ☰ 목차
            </button>
            <span style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace' }}>
              {series.title} · EP.{String(currentEp).padStart(2, '0')} / {episodes.length}
            </span>
          </div>
          <button onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: '#94a3b8', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', fontSize: 16 }}>
            ✕
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto" style={{ padding: '40px 24px' }}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <h2 style={{ fontSize: 22, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.3px', marginBottom: 24, lineHeight: 1.3 }}>
              {ep?.title}
            </h2>
            {ep?.content.split('\n\n').map((para, i) => (
              <p key={i} style={{ fontSize: 15, color: '#cbd5e1', lineHeight: 1.9, marginBottom: 20 }}>
                {para.trim()}
              </p>
            ))}
            {ep?.preview && (
              <div style={{ marginTop: 40, padding: '20px 24px', background: 'rgba(59,130,246,0.06)', borderLeft: '3px solid #3b82f6', borderRadius: '0 8px 8px 0' }}>
                <p style={{ fontSize: 11, color: '#3b82f6', fontFamily: 'monospace', letterSpacing: '2px', marginBottom: 8 }}>NEXT</p>
                <p style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.7, fontStyle: 'italic' }}>{ep.preview}</p>
              </div>
            )}
          </div>
        </div>

        {/* 하단 네비게이션 */}
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button onClick={() => setCurrentEp(p => Math.max(1, p - 1))}
            disabled={currentEp <= 1}
            style={{ padding: '8px 20px', background: currentEp <= 1 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: currentEp <= 1 ? '#334155' : '#94a3b8', borderRadius: 8, cursor: currentEp <= 1 ? 'not-allowed' : 'pointer', fontSize: 13 }}>
            ← 이전화
          </button>
          <span style={{ fontSize: 11, color: '#475569', fontFamily: 'monospace' }}>
            {currentEp} / {episodes.length}
          </span>
          <button onClick={() => setCurrentEp(p => Math.min(episodes.length, p + 1))}
            disabled={currentEp >= episodes.length}
            style={{ padding: '8px 20px', background: currentEp >= episodes.length ? 'rgba(255,255,255,0.03)' : '#3b82f6', border: 'none', color: currentEp >= episodes.length ? '#334155' : '#fff', borderRadius: 8, cursor: currentEp >= episodes.length ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 700 }}>
            다음화 →
          </button>
        </div>
      </div>
    </div>
  );
};

// ── 시리즈 카드 (미리보기 패널) ─────────────────────
const SeriesCard = ({ data }: { data: SeriesData }) => {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [startEp, setStartEp] = useState(1);
  const { series, episodes } = data;
  const firstEp = episodes[0];

  const openViewer = (ep: number) => { setStartEp(ep); setViewerOpen(true); };

  return (
    <>
      <div className="flex flex-col overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #08090f 0%, #181d2a 100%)', border: '1px solid rgba(255,255,255,0.07)' }}>

        {/* 커버 이미지 */}
        <div style={{ width: '100%', maxHeight: 280, overflow: 'hidden' }}>
          <div style={{ aspectRatio: '16/9', position: 'relative', overflow: 'hidden' }}>
            <CoverSlider images={series.cover_images} title={series.title} />
          </div>
        </div>

        {/* 시리즈 정보 */}
        <div style={{ padding: '20px 20px 0' }}>
          <div className="flex items-center justify-between mb-2">
            <span style={{ fontSize: 9, color: '#3b82f6', fontFamily: 'monospace', letterSpacing: '2px', textTransform: 'uppercase' }}>
              {series.genre}
            </span>
            {series.rating === 'adult' && (
              <span style={{ fontSize: 9, color: '#ef4444', fontFamily: 'monospace', background: 'rgba(239,68,68,0.1)', padding: '2px 6px', borderRadius: 3, border: '1px solid rgba(239,68,68,0.3)' }}>
                19+
              </span>
            )}
          </div>
          <h3 style={{ fontSize: 20, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.3px', marginBottom: 4 }}>
            {series.title}
          </h3>
          <p style={{ fontSize: 10, color: '#475569', fontFamily: 'monospace', marginBottom: 12 }}>
            원작: {series.original} · {series.author_ai}
          </p>
          <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.7, marginBottom: 16 }}>
            {series.description}
          </p>
        </div>

        {/* 서문 미리보기 */}
        {firstEp && (
          <div style={{ margin: '0 20px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, marginBottom: 16 }}>
            <p style={{ fontSize: 9, color: '#3b82f6', fontFamily: 'monospace', letterSpacing: '2px', marginBottom: 8 }}>
              EP.01 미리보기
            </p>
            <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.8, display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {firstEp.content}
            </p>
          </div>
        )}

        {/* 하단 버튼 */}
        <div style={{ padding: '0 20px 20px', display: 'flex', gap: 8, marginTop: 'auto' }}>
          <button onClick={() => openViewer(1)}
            className="flex-1 transition-all duration-200 hover:opacity-90"
            style={{ padding: '10px 0', background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            제1화부터 읽기
          </button>
          <button onClick={() => openViewer(episodes.length)}
            className="transition-all duration-200 hover:opacity-80"
            style={{ padding: '10px 16px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', borderRadius: 8, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            최신화
          </button>
        </div>
      </div>

      {viewerOpen && (
        <FullscreenViewer
          series={series}
          episodes={episodes}
          initialEp={startEp}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  );
};

// ── 메인 섹션 ────────────────────────────────────────
export default function LiteratureSection() {
  const [seriesList, setSeriesList] = useState<SeriesData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const files = ['GOLDVASE', 'CHAEGEUN'];
    Promise.all(
      files.map(id =>
        fetch(`/json/${id}.json`)
          .then(r => r.ok ? r.json() : null)
          .catch(() => null)
      )
    ).then(results => {
      setSeriesList(results.filter(Boolean) as SeriesData[]);
      setLoading(false);
    });
  }, []);

  return (
    <section id="literature" className="mb-12">
      <h2 className="text-2xl font-black mb-8 border-b-2 border-black pb-2 inline-block tracking-tight">
        AETHER 文學
      </h2>

      {loading ? (
        <div className="border border-dashed border-gray-200 rounded py-12 text-center">
          <p className="text-gray-400 text-sm font-light">연재물 불러오는 중...</p>
        </div>
      ) : seriesList.length === 0 ? (
        <div className="border border-dashed border-gray-200 rounded py-12 text-center">
          <p className="text-gray-400 text-sm font-light">연재 준비 중입니다.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {seriesList.map(data => (
            <SeriesCard key={data.series.id} data={data} />
          ))}
        </div>
      )}
    </section>
  );
}
