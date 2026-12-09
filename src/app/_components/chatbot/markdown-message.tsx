"use client";

import ReactMarkdown from "react-markdown";

interface MarkdownMessageProps {
  content: string;
}

export default function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          strong: ({ children }) => (
            <strong className="text-orange-2xl font-semibold">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="text-slate-600 italic">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="marker:text-orange-lg ml-4 list-disc space-y-1.5">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="marker:text-orange-xl ml-4 list-decimal space-y-1.5 marker:font-semibold">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          code: ({ children }) => (
            <code className="bg-orange-sm text-orange-xl rounded px-1.5 py-0.5 font-mono text-xs font-medium">
              {children}
            </code>
          ),
          h3: ({ children }) => (
            <h3 className="text-orange-2xl pt-1 text-sm font-semibold">
              {children}
            </h3>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
