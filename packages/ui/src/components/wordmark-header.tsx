// Purpose: Centered login header displaying a curved SEEBOARD display wordmark, tucked tagline, and optional section heading.
import { useId, type ReactNode } from "react";

export interface WordmarkHeaderProps {
  wordmark?: string;
  wordmarkLang?: string;
  tagline: string;
  sectionHeading?: string;
  topRightSlot?: ReactNode;
}

export function WordmarkHeader({
  wordmark = "SEEBOARD",
  wordmarkLang,
  tagline,
  sectionHeading,
  topRightSlot,
}: WordmarkHeaderProps) {
  const arcId = useId();

  return (
    <header className="w-full text-center">
      {topRightSlot && <div className="mb-6 flex justify-end">{topRightSlot}</div>}

      <h1
        lang={wordmarkLang}
        className="mx-auto flex w-full max-w-[360px] flex-col items-center font-wordmark font-normal text-accent-ink"
      >
        <span className="sr-only">{wordmark}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 420 124"
          className="h-auto w-full overflow-visible"
        >
          <defs>
            <path id={arcId} d="M 24 114 Q 210 -6 396 114" fill="none" />
          </defs>
          <text
            fill="currentColor"
            className="font-wordmark"
            style={{
              fontFamily: "var(--sb-font-family-wordmark)",
              fontSize: "60px",
              fontWeight: 400,
              letterSpacing: "3px",
            }}
          >
            <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
              {wordmark}
            </textPath>
          </text>
        </svg>
      </h1>

      <p className="mx-auto -mt-8 max-w-[260px] text-sm leading-snug text-ink-secondary">
        {tagline}
      </p>

      {sectionHeading && (
        <h2 className="mt-8 border-b border-border pb-3 text-base font-medium text-ink">
          {sectionHeading}
        </h2>
      )}
    </header>
  );
}
