import katex from "katex";
import { memo, useMemo } from "react";
import { cn } from "../../lib/format";

interface TexProps {
  math: string;
  block?: boolean;
  className?: string;
}

/** KaTeX renderer. Invalid LaTeX renders in red instead of throwing. */
export const Tex = memo(function Tex({ math, block = false, className }: TexProps) {
  const html = useMemo(
    () =>
      katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        output: "htmlAndMathml",
      }),
    [math, block],
  );
  const Tag = block ? "div" : "span";
  return <Tag className={cn(block && "tex-block", className)} dangerouslySetInnerHTML={{ __html: html }} />;
});
