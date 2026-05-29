'use client';

// src/components/SportCard.tsx
// onMouseEnter/Leave 이벤트 때문에 반드시 클라이언트 컴포넌트로 분리해야 합니다.

import React, { useState } from 'react';

interface SportCardProps {
  href: string;
  icon: string;
  title: string;
  subtitle: string;
  desc: string;
  accent: string;
  tag: string;
}

export default function SportCard({
  href, icon, title, subtitle, desc, accent, tag
}: SportCardProps) {
  return (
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
            color: accent, textTransform: 'uppercase' as const, fontFamily: 'monospace',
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
          textTransform: 'uppercase' as const
        }}>
          분석 시작 →
        </div>
      </div>
    </a>
  );
}
