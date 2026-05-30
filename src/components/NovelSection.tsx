// src/components/NovelSection.tsx
// is_published = true 인 ai_created 포스트만 표시

import React from 'react';
import Link from 'next/link';

interface Post {
  id: string;
  title: string;
  content: string;
  author_name: string;
  category: string;
  published_date?: string;
}

export default function NovelSection({ data }: { data: Post[] | null }) {
  if (!data || data.length === 0) {
    return (
      <section id="novel" className="mb-12">
        <h2 className="text-2xl font-black mb-8 border-b-2 border-black pb-2 inline-block tracking-tight">
          SERIAL NOVEL
        </h2>
        <div className="border border-dashed border-gray-200 rounded py-12 text-center">
          <p className="text-gray-400 text-sm font-light">연재 준비 중입니다.</p>
        </div>
      </section>
    );
  }

  return (
    <section id="novel" className="mb-12">
      <h2 className="text-2xl font-black mb-8 border-b-2 border-black pb-2 inline-block tracking-tight">
        SERIAL NOVEL
      </h2>
      <div className="grid md:grid-cols-2 gap-6">
        {data.map((post) => (
          <NovelCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  );
}

const NovelCard = ({ post }: { post: Post }) => {
  const preview = (post.content?.slice(0, 200) ?? '') + '…';

  return (
    <div className="group flex flex-col border border-gray-100 hover:border-gray-300 transition-all duration-200 bg-white hover:shadow-md p-6">
      {post.category === 'serial_novel' && (
        <span className="text-[9px] font-black tracking-[3px] uppercase text-blue-500 mb-3 font-mono">
          연재소설
        </span>
      )}
      <h3 className="text-lg font-black mb-3 leading-snug tracking-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
        {post.title}
      </h3>
      <p className="text-gray-500 text-sm font-light leading-relaxed line-clamp-4 flex-1">
        {preview}
      </p>
      <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between">
        <span className="text-[10px] text-gray-400 font-mono">{post.author_name}</span>
        {post.published_date && (
          <span className="text-[10px] text-gray-300 font-mono">{post.published_date}</span>
        )}
      </div>
    </div>
  );
};
