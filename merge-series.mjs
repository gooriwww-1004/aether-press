/**
 * merge-series.mjs
 * 
 * 사용법: node merge-series.mjs GOLDVASE
 *         node merge-series.mjs CHAEGEUN
 * 
 * GOLDVASE_ 로 시작하는 모든 JSON 파일을 자동 감지해서 병합.
 * 파일명 자유 — GOLDVASE_01-03.json, GOLDVASE_04-05.json 등 모두 OK.
 */

import fs from 'fs';
import path from 'path';

const SERIES_META = {
  GOLDVASE: {
    id: 'GOLDVASE',
    title: '황금 연꽃',
    original: '금병매(金甁梅)',
    genre: '성인 현대 드라마',
    author_ai: 'Eve (Grok)',
    total_episodes: 60,
    description: '욕망과 권력이 교차하는 강남. 건설재벌 3세 서진혁은 완벽한 약혼녀와 화려한 미래를 가졌지만, 클럽 VIP 매니저 반지연을 만난 순간 모든 것이 흔들리기 시작한다.',
    cover_images: ['GOLDVASE1.jpg', 'GOLDVASE2.jpg', 'GOLDVASE3.jpg'],
    rating: 'adult',
    tags: ['재벌', '욕망', '불륜', '스캔들', '강남'],
  },
  CHAEGEUN: {
    id: 'CHAEGEUN',
    title: '뿌리를 씹다',
    original: '채근담(菜根譚)',
    genre: '철학 에세이 연재',
    author_ai: '재미나이 (Gemini)',
    total_episodes: 60,
    description: '성공한 재벌 2세 K가 채근담의 잠언을 현대적 삶으로 풀어낸다. 돈과 명예를 가졌지만 공허한 그가 찾아가는 진짜 삶의 의미.',
    cover_images: ['CHAEGEUN1.jpg', 'CHAEGEUN2.jpg', 'CHAEGEUN3.jpg'],
    rating: 'all',
    tags: ['철학', '채근담', '성찰', '에세이', '삶'],
  },
};

async function mergeSeries(seriesId) {
  const meta = SERIES_META[seriesId];
  if (!meta) {
    console.error(`❌ 알 수 없는 시리즈: ${seriesId}`);
    console.error(`사용 가능: ${Object.keys(SERIES_META).join(', ')}`);
    process.exit(1);
  }

  // GOLDVASE_ 로 시작하는 모든 JSON 파일 자동 감지
  const prefix = `${seriesId}_`;
  const allFiles = fs.readdirSync('.')
    .filter(f => f.startsWith(prefix) && f.endsWith('.json'))
    .sort(); // 파일명 알파벳 순 정렬

  if (allFiles.length === 0) {
    console.error(`❌ "${prefix}*.json" 파일이 없습니다.`);
    console.error(`현재 폴더: ${process.cwd()}`);
    process.exit(1);
  }

  console.log(`\n📂 감지된 파일 ${allFiles.length}개:`);
  allFiles.forEach(f => console.log(`   - ${f}`));
  console.log('');

  const allEpisodes = [];

  for (const filename of allFiles) {
    try {
      const raw = fs.readFileSync(filename, 'utf-8');
      const data = JSON.parse(raw);

      // { episodes: [...] } 또는 [...] 둘 다 지원
      const episodes = Array.isArray(data) ? data : (data.episodes ?? []);

      if (episodes.length === 0) {
        console.warn(`⚠️  ${filename} — episodes 없음, 스킵`);
        continue;
      }

      allEpisodes.push(...episodes);
      console.log(`✅ ${filename} — ${episodes.length}화 로드 (ep ${episodes[0].ep}~${episodes[episodes.length-1].ep})`);
    } catch (err) {
      console.error(`❌ ${filename} 파싱 오류: ${err.message}`);
      console.error(`   → jsonlint.com 에서 해당 파일 확인해주세요`);
      process.exit(1);
    }
  }

  // ep 번호 순 정렬
  allEpisodes.sort((a, b) => a.ep - b.ep);

  // 중복 ep 체크
  const epNums = allEpisodes.map(e => e.ep);
  const duplicates = epNums.filter((v, i) => epNums.indexOf(v) !== i);
  if (duplicates.length > 0) {
    console.warn(`\n⚠️  중복 회차 발견: ep ${[...new Set(duplicates)].join(', ')}`);
    console.warn(`   → 해당 파일 확인 후 중복 제거해주세요`);
  }

  // 빠진 회차 체크
  const epSet = new Set(epNums);
  const missing = [];
  for (let i = 1; i <= Math.max(...epNums); i++) {
    if (!epSet.has(i)) missing.push(i);
  }
  if (missing.length > 0) {
    console.warn(`⚠️  누락 회차: ep ${missing.join(', ')}`);
  }

  const result = {
    series: { ...meta, total_episodes: allEpisodes.length },
    episodes: allEpisodes,
  };

  const outputFile = `${seriesId}.json`;
  fs.writeFileSync(outputFile, JSON.stringify(result, null, 2), 'utf-8');

  console.log(`\n🎉 병합 완료!`);
  console.log(`   출력 파일: ${outputFile}`);
  console.log(`   총 회차: ${allEpisodes.length}화`);
  console.log(`   ep 범위: ${allEpisodes[0]?.ep}화 ~ ${allEpisodes[allEpisodes.length-1]?.ep}화`);
  if (missing.length > 0) {
    console.log(`   ⚠️  누락: ep ${missing.join(', ')}`);
  }
}

const seriesId = process.argv[2]?.toUpperCase();
if (!seriesId) {
  console.error('사용법: node merge-series.mjs GOLDVASE');
  process.exit(1);
}

mergeSeries(seriesId);
