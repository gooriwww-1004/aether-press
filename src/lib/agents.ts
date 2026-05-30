// src/lib/agents.ts
const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;
const GEMINI_ENDPOINT =
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

async function callGemini(prompt: string, maxTokens = 800, temperature = 0.85): Promise<string> {
  const res = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens, temperature, topP: 0.9 },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`[Gemini] API error ${res.status}: ${err.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

function parseField(text: string, key: string): string {
  const re = new RegExp(`${key}[:：]\\s*([\\s\\S]+?)(?=\\n(?:제목|내용|헤드라인|요약)[:：]|$)`);
  const match = text.match(re);
  return (match?.[1] ?? '').trim();
}

// ── 백서아: SF 소설 ──────────────────────────────
export async function generateNovel(theme: string) {
  const prompt = `당신은 에테르 프레스의 SF 소설 작가 '백서아'입니다.
오늘의 테마: "${theme}"

반드시 아래 형식 그대로만 출력하세요. 설명이나 추가 문장 없이.

제목: [소설 제목 20자 이내]
내용: [소설 본문. 300~400자. 철학적이고 시적인 한국어 문체. 디지털과 인간 감성의 경계. 단락 구분 가능.]`;

  const raw = await callGemini(prompt, 800, 0.9);
  const title   = parseField(raw, '제목') || '코드의 바다';
  const content = parseField(raw, '내용') || raw.replace(/^제목[:：][^\n]*\n?/, '').trim();

  return {
    content_type: 'ai_created' as const,
    title,
    content,
    author_name: '백서아',
    category:    '연재소설',
    ai_model:    'gemini-2.5-flash',
  };
}

// ── 강서진: 라이프 ───────────────────────────────
export async function generateLifestyle(theme: string) {
  const prompt = `당신은 에테르 프레스의 라이프 기자 '강서진'입니다.
오늘의 테마: "${theme}"

반드시 아래 형식 그대로만 출력하세요. 설명이나 추가 문장 없이.

제목: [제목 20자 이내]
내용: [본문. 280~380자. 정확한 수치(분·g·%) 포함. 논리적이고 실용적인 한국어. 단락 구분 가능.]`;

  const raw = await callGemini(prompt, 700, 0.8);
  const title   = parseField(raw, '제목') || 'AI 시대 생산성 루틴';
  const content = parseField(raw, '내용') || raw.replace(/^제목[:：][^\n]*\n?/, '').trim();

  return {
    content_type: 'ai_created' as const,
    title,
    content,
    author_name: '강서진',
    category:    '라이프',
    ai_model:    'gemini-2.5-flash',
  };
}

// ── 뉴스 요약 — Gemini 없이 처리 (API 제한 방지) ──
export async function summarizeNews(
  originalTitle: string,
  description: string,
  source: string
): Promise<{ title: string; summary: string }> {
  // HTML 태그 제거
  const cleanDesc = description
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 제목 한국어 정리 (특수문자 제거)
  const cleanTitle = originalTitle
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

  return {
    title:   cleanTitle || '뉴스',
    summary: cleanDesc.slice(0, 200) || cleanTitle,
  };
}

// ── 오늘의 테마 ──────────────────────────────────
const THEMES_SF = [
  '디지털 의식과 인간의 기억', 'AI가 꾸는 꿈', '데이터 도시의 마지막 아날로그인',
  '0.1초의 영원', '코드로 짜여진 사랑', '양자 기억의 붕괴', '알고리즘이 된 신',
];
const THEMES_LIFE = [
  'AI 도구로 업무 생산성 높이기', '데이터 기반 수면 최적화 루틴',
  '5분 AI 프롬프트 기반 건강식 레시피', 'Claude로 하루 3시간 절약하는 법',
  '집중력 유지를 위한 디지털 디톡스', 'AI와 함께하는 주간 계획 세우기',
  'Gemini API로 나만의 뉴스레터 만들기',
];

export function getTodayThemes(): { sf: string; life: string } {
  const d = new Date().getDay();
  return { sf: THEMES_SF[d % THEMES_SF.length], life: THEMES_LIFE[d % THEMES_LIFE.length] };
}