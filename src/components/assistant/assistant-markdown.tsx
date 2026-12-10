'use client';

import Link from 'next/link';
import Markdown from 'react-markdown';
import { safeAppPath } from '@/utils/assistant';

// Không rehype-raw, không remark-gfm: HTML thô bị bỏ, URL trần không thành link, không có ảnh
const ALLOWED = ['p', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'code', 'br'];

export function AssistantMarkdown({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown
        allowedElements={ALLOWED}
        unwrapDisallowed
        skipHtml
        urlTransform={safeAppPath}
        components={{
          a: ({ href, children }) =>
            href ? (
              <Link href={href} onClick={onNavigate} className="font-medium text-primary underline underline-offset-2">
                {children}
              </Link>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
