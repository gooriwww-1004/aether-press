'use client';

// src/components/SportsSection.tsx
// onMouseEnter/Leave 이벤트 포함 → 클라이언트 컴포넌트 필수

import React from 'react';
import SportCard from './SportCard';

const SPORTS_HUB_URL = 'https://millennium-sports.vercel.app';
const BASEBALL_URL   = 'https://millennium-sports-qbty.vercel.app';
const SOCCER_URL     = 'https://millennium-sports-soccer-sim.vercel.app';

export default function SportsSection() {
  return (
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
              포아송 &amp; 음이항분포 5,000회 시뮬레이션 · EV 등급
            </p>
          </div>

          {/* 호버 버튼 — CSS 클래스로 처리 (이벤트 핸들러 불필요) */}
          <div
            className="flex-shrink-0 px-7 py-3 rounded-lg text-sm font-bold tracking-wide text-white whitespace-nowrap
                        transition-transform duration-200 group-hover:scale-105"
            style={{ background: '#3b82f6' }}
          >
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
  );
}
