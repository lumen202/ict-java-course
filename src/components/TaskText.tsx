"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { splitTaskText } from "@/lib/task-text";

const FOLD_LINES = 30;
const FOLD_LINE_CHARS = 400;

function isLong(text: string): boolean {
  const lines = text.split("\n");
  return lines.length > FOLD_LINES || lines.some((l) => l.length > FOLD_LINE_CHARS);
}

function CodeBox({ text }: { text: string }) {
  const long = isLong(text);
  const singleLine = !text.includes("\n");
  const [open, setOpen] = useState(false);
  // "copied": in the clipboard. "selected": the browser refused the clipboard, so the text is selected for Ctrl+C.
  const [copied, setCopied] = useState<false | "copied" | "selected">(false);
  const codeRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const folded = long && !open;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function selectText() {
    const el = codeRef.current;
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (!el || !sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  async function copy() {
    let result: "copied" | "selected" = "copied";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(text);
    } catch {
      selectText();
      result = "selected";
    }
    setCopied(result);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), result === "copied" ? 2000 : 6000);
  }

  const fade = folded
    ? "linear-gradient(to bottom, #000 55%, transparent)"
    : undefined;

  return (
    <div>
      <div className="relative rounded-xl bg-zinc-900/[0.06] dark:bg-white/10">
        <button
          type="button"
          aria-label="Copy this code"
          onClick={copy}
          className="absolute right-2 top-2 rounded-md border border-zinc-300 bg-white/80 px-2 py-0.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-white dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {copied === "copied" ? "✓ Copied" : copied === "selected" ? "Press Ctrl+C" : "📋 Copy"}
        </button>
        {/* The button's label stays "Copy this code"; this line tells a screen reader what happened. */}
        <span className="sr-only" aria-live="polite">
          {copied === "copied" ? "Copied" : copied === "selected" ? "Copying was blocked. The code is selected: press Ctrl+C." : ""}
        </span>
        <div
          ref={codeRef}
          className="px-3 pb-3 pt-10 font-mono text-xs leading-relaxed whitespace-pre-wrap"
          style={{
            overflowWrap: "anywhere",
            tabSize: 4,
            ...(folded
              ? {
                  maxHeight: "9.5rem",
                  overflow: "hidden",
                  maskImage: fade,
                  WebkitMaskImage: fade,
                }
              : {}),
          }}
        >
          {text}
        </div>
      </div>
      {long && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="text-xs font-medium text-amber-700 underline underline-offset-2 hover:text-amber-600 dark:text-amber-400"
          >
            {open ? "Show less" : "Show all of it"}
          </button>
          {folded && singleLine && (
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              One line — press Copy, then paste it.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Renders a lesson step's text: sentences as plain wrapped text, code samples
 * in a copyable monospace box. `className` goes on the wrapper (spacing and
 * text styles); `prefix` is shown before the first prose block (or on its own
 * line when the text starts with code).
 */
export default function TaskText({
  text,
  className,
  prefix,
}: {
  text: string;
  className?: string;
  prefix?: ReactNode;
}) {
  const blocks = splitTaskText(text);
  const startsWithCode = blocks[0]?.kind === "code";
  return (
    <div className={`${className ?? ""} space-y-2`.trim()}>
      {prefix && startsWithCode && <div>{prefix}</div>}
      {blocks.map((b, i) =>
        b.kind === "code" ? (
          <CodeBox key={i} text={b.text} />
        ) : (
          <div key={i} className="whitespace-pre-wrap break-words">
            {i === 0 && prefix}
            {b.text}
          </div>
        ),
      )}
    </div>
  );
}
