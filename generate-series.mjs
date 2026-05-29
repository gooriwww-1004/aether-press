/**
 * generate-series.mjs
 * 
 * 사용법: node generate-series.mjs
 * 
 * 역할:
 *  1. Gemini API로 고전 재해석 창작물 100화를 3,000자씩 생성
 *  2. Supabase posts 테이블에 scheduled_at(발행 예정일) 세팅해서 일괄 업로드
 * 
 * 실행 전 준비:
 *  - .env.local 에 GEMINI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY 있어야 함
 *  - npm install @google/generative-ai @supabase/supabase-js dotenv
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// .env.local 로드
dotenv.config({ path: '.env.local' });

// ── 설정 ─────────────────────────────────────────────
const SERIES_TITLE   = '재해석: 삼국지 — 현대 서울편';   // ← 원하는 제목으로 변경
const CLASSIC_SOURCE = '삼국지연의';                        // ← 원작 고전
const TOTAL_EPISODES = 100;
const START_DATE     = new Date('2026-06-01');              // ← 1화 발행 시작일
const CATEGORY       = 'serial_novel';
const AUTHOR_NAME    = 'AI × Millennium Session';
const AI_MODEL       = 'gemini-2.0-flash';

// ── 클라이언트 초기화 ────────────────────────────────
const genAI    = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { realtime: { transport: ws } }
);

// ── 프롬프트 생성 ────────────────────────────────────
function buildPrompt(episodeNumber) {
  return `
당신은 뛰어난 한국어 소설 작가입니다.
고전 「${CLASSIC_SOURCE}」의 인물과 사건을 현대 한국(서울, 2020년대)으로 재해석한 연재 소설을 씁니다.

[규칙]
- 반드시 한국어로 작성
- 정확히 3,000자 분량 (띄어쓰기 포함)
- 현대적 배경: 재벌, 스타트업, 정치, SNS 등 현대 요소 적극 활용
- 원작 인물의 성격과 관계를 유지하되 직업·배경을 현대화
- 문체: 긴박감 있는 현대 장편소설 스타일
- 각 화는 독립적으로 읽혀도 좋지만 연속성 유지
- 화 번호 제목 형식: 「제${episodeNumber}화: [소제목]」으로 시작

[현재 화]
제${episodeNumber}화를 작성하세요.
전체 100화 중 ${episodeNumber}번째 에피소드입니다.
${episodeNumber === 1 ? '첫 화이므로 인물 소개와 세계관 설정을 포함하세요.' : ''}
${episodeNumber === 100 ? '마지막 화이므로 모든 갈등을 해소하고 완결하세요.' : ''}

제목(소제목 포함)과 본문만 출력하세요. 설명이나 메타 텍스트 없이.
  `.trim();
}

// ── 제목 추출 (첫 줄에서) ────────────────────────────
function extractTitle(content) {
  const firstLine = content.split('\n')[0].trim();
  return firstLine.replace(/^「|」$/g, '').trim();
}

// ── 요약 생성 (앞 150자) ────────────────────────────
function extractSummary(content) {
  const body = content.split('\n').slice(1).join(' ').trim();
  return body.slice(0, 150) + '…';
}

// ── scheduled_at 계산 ───────────────────────────────
function getScheduledDate(episodeIndex) {
  const d = new Date(START_DATE);
  d.setDate(d.getDate() + episodeIndex); // 매일 1화씩
  return d.toISOString();
}

// ── 딜레이 ──────────────────────────────────────────
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ── 메인 ────────────────────────────────────────────
async function main() {
  const model = genAI.getGenerativeModel({ model: AI_MODEL });

  console.log(`\n🚀 ${SERIES_TITLE} 100화 생성 시작\n`);

  for (let ep = 1; ep <= TOTAL_EPISODES; ep++) {
    console.log(`📝 제${ep}화 생성 중...`);

    let content = '';
    let retries = 0;

    while (retries < 3) {
      try {
        const result = await model.generateContent(buildPrompt(ep));
        content = result.response.text().trim();
        break;
      } catch (err) {
        retries++;
        console.warn(`  ⚠️  재시도 ${retries}/3 — ${err.message}`);
        await sleep(5000 * retries);
      }
    }

    if (!content) {
      console.error(`  ❌ 제${ep}화 생성 실패, 스킵`);
      continue;
    }

    const title       = extractTitle(content);
    const summary     = extractSummary(content);
    const scheduledAt = getScheduledDate(ep - 1);

    const { error } = await supabase.from('posts').insert({
      content_type:  'ai_created',
      title,
      summary,
      content,
      category:      CATEGORY,
      author_name:   AUTHOR_NAME,
      ai_model:      AI_MODEL,
      scheduled_at:  scheduledAt,
      is_published:  false,
      published_date: scheduledAt.split('T')[0],
    });

    if (error) {
      console.error(`  ❌ Supabase 저장 실패 (제${ep}화):`, error.message);
    } else {
      console.log(`  ✅ 제${ep}화 저장 완료 — 발행 예정: ${scheduledAt.split('T')[0]}`);
    }

    // Gemini API 분당 제한 방지 — 2초 대기
    await sleep(2000);
  }

  console.log('\n🎉 전체 생성 완료!\n');
}

main().catch(console.error);
