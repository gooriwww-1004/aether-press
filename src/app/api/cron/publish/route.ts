// src/app/api/cron/publish/route.ts
// Vercel Cron Job: 매일 09:00 KST (00:00 UTC) 실행
// scheduled_at 이 오늘 이전인 미발행 포스트를 is_published = true 로 전환

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Service Role Key 사용 (RLS 우회) — 환경변수에 추가 필요
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  // Vercel Cron 인증 확인
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date().toISOString();

  // scheduled_at <= 지금 이고 아직 미발행인 것들 발행 처리
  const { data, error } = await supabase
    .from('posts')
    .update({ is_published: true })
    .eq('is_published', false)
    .lte('scheduled_at', now)
    .select('id, title, scheduled_at');

  if (error) {
    console.error('[cron/publish] error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  console.log(`[cron/publish] ${data?.length ?? 0}개 발행 완료`);
  return NextResponse.json({
    published: data?.length ?? 0,
    items: data?.map(d => ({ id: d.id, title: d.title, scheduled_at: d.scheduled_at })),
  });
}
