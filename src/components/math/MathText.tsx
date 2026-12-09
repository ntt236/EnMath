"use client";

import * as React from "react";
import katex from "katex";
import { cn } from "@/lib/utils";

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  type: "text" | "inline" | "display";
  value: string;
}

function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: input.slice(lastIndex, match.index),
      });
    }
    const token = match[0];
    if (token.startsWith("$$") && token.endsWith("$$")) {
      segments.push({ type: "display", value: token.slice(2, -2).trim() });
    } else {
      segments.push({ type: "inline", value: token.slice(1, -1).trim() });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ type: "text", value: input.slice(lastIndex) });
  }

  return segments;
}

export function MathText({ text, className }: MathTextProps) {
  const segments = React.useMemo(() => parseMathSegments(text), [text]);

  return (
    <span className={cn("leading-relaxed", className)}>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        try {
          const html = katex.renderToString(seg.value, {
            displayMode: seg.type === "display",
            throwOnError: false,
            strict: "ignore",
          });
          return (
            <span
              key={idx}
              className={
                seg.type === "display"
                  ? "my-2 block max-w-full overflow-x-auto"
                  : "inline-block max-w-full overflow-x-auto align-bottom"
              }
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <code key={idx}>{seg.value}</code>;
        }
      })}
    </span>
  );
}
