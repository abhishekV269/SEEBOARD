// Purpose: Accessible sideways-swipe tab carousel with optional default overview slide and floating glass pill switcher.
"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

export interface SwipeTabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
}

export interface SwipeTabsProps {
  tabs: ReadonlyArray<SwipeTabItem>;
  ariaLabel: string;
  overviewContent?: ReactNode;
  overviewAriaLabel?: string;
  overviewBackLabel?: string;
  defaultTabId?: string;
  fixedFrame?: boolean;
  onTabChange?: (tabId: string | null) => void;
}

const INTERACTIVE_SELECTOR = "button, a, input, select, textarea, [role='button'], [data-no-swipe]";

function hasHorizontalScrollAncestor(target: HTMLElement | null, boundary: HTMLElement | null): boolean {
  let el: HTMLElement | null = target;
  while (el && el !== boundary) {
    if (el.scrollWidth > el.clientWidth + 2) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function SwipeTabs({
  tabs,
  ariaLabel,
  overviewContent,
  overviewAriaLabel = "Overview",
  overviewBackLabel = "Back to overview",
  defaultTabId,
  fixedFrame = false,
  onTabChange,
}: SwipeTabsProps) {
  const baseId = useId();
  const hasOverview = Boolean(overviewContent);
  const initialSelectedTabIndex = defaultTabId
    ? tabs.findIndex((t) => t.id === defaultTabId)
    : hasOverview
      ? -1
      : 0;

  // Slide index includes the optional overview at index 0.
  const initialSlide = hasOverview
    ? initialSelectedTabIndex >= 0
      ? initialSelectedTabIndex + 1
      : 0
    : Math.max(0, initialSelectedTabIndex);

  const [slideIndex, setSlideIndex] = useState(initialSlide);
  const [leavingSlide, setLeavingSlide] = useState<number | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);

  const totalSlides = hasOverview ? tabs.length + 1 : tabs.length;
  const activeTabIndex = hasOverview ? slideIndex - 1 : slideIndex; // -1 when on overview

  useEffect(() => {
    if (leavingSlide === null) {
      return;
    }
    const timer = window.setTimeout(() => setLeavingSlide(null), 320);
    return () => window.clearTimeout(timer);
  }, [leavingSlide]);

  function selectSlide(nextSlide: number) {
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextSlide));
    if (clamped !== slideIndex) {
      setLeavingSlide(slideIndex);
    }
    setSlideIndex(clamped);
    const tabIdx = hasOverview ? clamped - 1 : clamped;
    onTabChange?.(tabIdx >= 0 ? (tabs[tabIdx]?.id ?? null) : null);
  }

  function handleTabClick(tabIndex: number) {
    const targetSlide = hasOverview ? tabIndex + 1 : tabIndex;
    if (hasOverview && slideIndex === targetSlide) {
      selectSlide(0);
      return;
    }
    selectSlide(targetSlide);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentTab = activeTabIndex >= 0 ? activeTabIndex : 0;
    let targetTab: number | null = null;
    if (event.key === "ArrowRight") {
      targetTab = activeTabIndex < 0 ? 0 : (currentTab + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      targetTab = (currentTab - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      targetTab = 0;
    } else if (event.key === "End") {
      targetTab = tabs.length - 1;
    } else if (event.key === "Escape" && hasOverview && slideIndex > 0) {
      event.preventDefault();
      selectSlide(0);
      return;
    }

    if (targetTab !== null) {
      event.preventDefault();
      selectSlide(hasOverview ? targetTab + 1 : targetTab);
      tabRefs.current[targetTab]?.focus();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) {
      return;
    }
    if (hasHorizontalScrollAncestor(target, viewportRef.current)) {
      return;
    }
    pointerStartRef.current = { x: event.clientX, y: event.clientY, active: false };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    if (!start) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (!start.active) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        start.active = true;
        setIsDragging(true);
      } else if (Math.abs(dy) > 12) {
        pointerStartRef.current = null;
        return;
      } else {
        return;
      }
    }

    const atStart = slideIndex === 0 && dx > 0;
    const atEnd = slideIndex === totalSlides - 1 && dx < 0;
    setDragOffsetPx(atStart || atEnd ? dx * 0.25 : dx);
  }

  function finishSwipe() {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start?.active) {
      setDragOffsetPx(0);
      setIsDragging(false);
      return;
    }

    if (dragOffsetPx <= -48 && slideIndex < totalSlides - 1) {
      selectSlide(slideIndex + 1);
    } else if (dragOffsetPx >= 48 && slideIndex > 0) {
      selectSlide(slideIndex - 1);
    }

    setDragOffsetPx(0);
    setIsDragging(false);
  }

  if (tabs.length === 0) {
    return null;
  }

  return (
    <div
      className={`flex flex-col ${
        fixedFrame ? "lg:min-h-0 lg:flex-1 lg:justify-between" : ""
      }`}
    >
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishSwipe}
        onPointerCancel={finishSwipe}
        className={`overflow-hidden touch-pan-y select-text ${
          fixedFrame ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : ""
        }`}
      >
        <div
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && event.propertyName === "transform") {
              setLeavingSlide(null);
            }
          }}
          className={`flex items-start ${
            fixedFrame ? "lg:min-h-0 lg:flex-1 lg:items-stretch" : ""
          } ${
            isDragging
              ? "transition-none"
              : "transition-transform duration-300 ease-out motion-reduce:transition-none"
          }`}
          style={{
            transform: `translate3d(calc(-${slideIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
        >
          {hasOverview && (
            <div
              key="overview"
              role="region"
              aria-label={overviewAriaLabel}
              aria-hidden={slideIndex !== 0}
              inert={slideIndex !== 0 ? true : undefined}
              className={`w-full shrink-0 ${
                slideIndex === 0 || leavingSlide === 0 || isDragging
                  ? fixedFrame
                    ? "lg:h-full lg:overflow-y-auto"
                    : ""
                  : "h-0 overflow-hidden"
              }`}
            >
              {overviewContent}
            </div>
          )}

          {tabs.map((tab, index) => {
            const targetSlide = hasOverview ? index + 1 : index;
            const isActive = slideIndex === targetSlide;
            const keepHeight = isActive || leavingSlide === targetSlide || isDragging;
            return (
              <div
                key={tab.id}
                id={`${baseId}-panel-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${tab.id}`}
                aria-hidden={!isActive}
                inert={!isActive ? true : undefined}
                className={`w-full shrink-0 ${
                  keepHeight
                    ? fixedFrame
                      ? "lg:flex lg:h-full lg:min-h-0 lg:flex-col"
                      : ""
                    : "h-0 overflow-hidden"
                }`}
              >
                {hasOverview && (
                  <div className="mb-2 flex shrink-0 justify-start">
                    <button
                      type="button"
                      onClick={() => selectSlide(0)}
                      className="inline-flex min-h-touch items-center gap-1.5 rounded-pill border border-border-glass bg-glass px-3 text-xs font-medium text-ink-secondary backdrop-blur-md transition-colors hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <span aria-hidden="true">←</span>
                      <span>{overviewBackLabel}</span>
                    </button>
                  </div>
                )}
                <div className={fixedFrame ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : ""}>
                  {tab.content}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mx-auto mt-3 flex w-full max-w-xl shrink-0 justify-center px-2">
        <div
          role="tablist"
          aria-label={ariaLabel}
          onKeyDown={handleTabKeyDown}
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          className="relative grid w-full items-center rounded-pill border border-border-glass bg-glass-strong p-1.5 shadow-md backdrop-blur-xl"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-1.5 left-1.5 rounded-pill border border-border-glass bg-accent-subtle shadow-sm transition-all duration-300 ease-out motion-reduce:transition-none ${
              activeTabIndex >= 0 ? "opacity-100" : "opacity-0"
            }`}
            style={{
              width: `calc((100% - 12px) / ${tabs.length})`,
              transform: `translateX(${Math.max(0, activeTabIndex) * 100}%)`,
            }}
          />

          {tabs.map((tab, index) => {
            const isActive = index === activeTabIndex;
            const focusableWhenOverview = activeTabIndex < 0 && index === 0;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={isActive || focusableWhenOverview ? 0 : -1}
                onClick={() => handleTabClick(index)}
                className={[
                  "relative z-10 flex min-h-touch items-center justify-center gap-1.5 rounded-pill px-2 py-2 text-center text-xs font-medium transition-colors sm:px-3 sm:text-sm",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                  isActive ? "font-semibold text-accent-ink" : "text-ink-secondary hover:text-ink",
                ].join(" ")}
              >
                {tab.icon && (
                  <span aria-hidden="true" className="hidden shrink-0 sm:inline-flex">
                    {tab.icon}
                  </span>
                )}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
