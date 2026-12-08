import { useState, useMemo, useCallback } from "react";
import { m } from "framer-motion";
import {
  BookOpen,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const getUpdatedAtMs = (comic) => {
  if (typeof comic.updatedAtMs === "number") return comic.updatedAtMs;
  if (!comic.updatedAt) return 0;
  const parsed = Date.parse(comic.updatedAt);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const formatDate = (dateString) => {
  if (!dateString) return "No date";
  try {
    const parsed = new Date(dateString);
    if (Number.isNaN(parsed.getTime())) return "Invalid date";
    return dateFormatter.format(parsed);
  } catch {
    return "Invalid date";
  }
};

const CoverPlaceholder = ({ compact = false }) => (
  <div
    aria-hidden="true"
    className="w-full h-full bg-subtle border border-line-subtle flex flex-col items-center justify-center text-ink-muted select-none"
  >
    <BookOpen className={compact ? "w-5 h-5" : "w-7 h-7"} strokeWidth={1.75} />
    {!compact && <span className="text-[11px] font-medium mt-1.5">No cover</span>}
  </div>
);

export const Home = ({
  comics,
  loading,
  error,
  canEdit,
  onRetry,
  onIncrementEpisode,
  onOpenAddComic,
  onNavigate,
}) => {
  const { showNSFW } = useAuth();
  const [incrementingId, setIncrementingId] = useState(null);
  const [brokenThumbs, setBrokenThumbs] = useState(() => new Set());

  const sortedComics = useMemo(() => {
    return [...comics].sort((a, b) => getUpdatedAtMs(b) - getUpdatedAtMs(a));
  }, [comics]);

  const spotlightComic = sortedComics[0] || null;
  const recentShelf = useMemo(() => sortedComics.slice(1, 7), [sortedComics]);

  const stats = useMemo(() => {
    const total = comics.length;
    let nsfwCount = 0;
    let addedWeek = 0;
    let addedMonth = 0;

    const now = Date.now();
    const oneWeekAgo = now - SEVEN_DAYS_MS;
    const oneMonthAgo = now - THIRTY_DAYS_MS;

    for (let i = 0; i < total; i++) {
      const c = comics[i];
      if (c.isNSFW) nsfwCount++;
      const time = getUpdatedAtMs(c);
      if (time >= oneMonthAgo) {
        addedMonth++;
        if (time >= oneWeekAgo) addedWeek++;
      }
    }

    return {
      total,
      normalCount: total - nsfwCount,
      nsfwCount,
      addedWeek,
      addedMonth,
    };
  }, [comics]);

  const handleMarkBrokenThumb = useCallback((id) => {
    setBrokenThumbs((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleQuickPlusOne = useCallback(
    async (comic) => {
      if (!canEdit || !onIncrementEpisode) return;
      setIncrementingId(comic.id);
      await onIncrementEpisode(comic.id, {
        episode: (parseInt(comic.episode, 10) || 0) + 1,
      });
      setIncrementingId(null);
    },
    [canEdit, onIncrementEpisode]
  );

  return (
    <div className="w-full space-y-10">
      {/* Page Title & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line-subtle">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink-primary">
            Your Reading Shelf
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary mt-1.5">
            Pick up where you left off, check recent updates, and keep your comic episodes current.
          </p>
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={onOpenAddComic}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] self-start sm:self-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            <span>Add Comic</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate("list")}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] self-start sm:self-auto whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Browse Catalog</span>
          </button>
        )}
      </div>

      {/* Top Asymmetric Stage: Spotlight Comic (8 cols) + Archive Summary (4 cols) */}
      <section
        aria-label="Latest reading spotlight and archive summary"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Spotlight Latest Comic */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-8 bg-surface/95 border border-line-subtle rounded-[14px] p-5 sm:p-7 shadow-[var(--shadow-sm)] flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-lg font-bold text-ink-primary">Continue Reading</h2>
            {spotlightComic && (
              <span className="text-xs font-medium text-ink-muted inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Updated {formatDate(spotlightComic.updatedAt)}</span>
              </span>
            )}
          </div>

          {loading && comics.length === 0 ? (
            <div className="flex flex-col sm:flex-row gap-5 items-start animate-pulse">
              <div className="w-32 h-44 rounded-[10px] bg-subtle flex-shrink-0" />
              <div className="flex-1 space-y-3 w-full">
                <div className="h-7 bg-subtle rounded w-3/4" />
                <div className="h-4 bg-subtle rounded w-1/2" />
                <div className="h-10 bg-subtle rounded w-44 mt-4" />
              </div>
            </div>
          ) : error && comics.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-ink-secondary">Unable to load comics right now.</p>
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-line-strong bg-subtle hover:bg-canvas text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-150"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Reload Data</span>
              </button>
            </div>
          ) : spotlightComic ? (
            <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
              <div className="w-32 sm:w-36 aspect-[3/4.2] rounded-[10px] overflow-hidden border border-line-subtle flex-shrink-0 shadow-[var(--shadow-sm)]">
                {spotlightComic.thumbnail && !brokenThumbs.has(spotlightComic.id) ? (
                  <img
                    src={spotlightComic.thumbnail}
                    alt={`${spotlightComic.title} cover`}
                    width={144}
                    height={202}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={() => handleMarkBrokenThumb(spotlightComic.id)}
                  />
                ) : (
                  <CoverPlaceholder />
                )}
              </div>

              <div className="min-w-0 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[6px] bg-accent-soft text-accent text-xs font-bold tabular-nums">
                      Episode {spotlightComic.episode}
                    </span>
                    {showNSFW && spotlightComic.isNSFW && (
                      <span className="px-2 py-1 rounded-[6px] bg-danger-soft text-danger text-xs font-bold">
                        18+
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-extrabold text-ink-primary leading-tight break-words">
                    {spotlightComic.title}
                  </h3>

                  {spotlightComic.alternativeTitles?.length > 0 && (
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      Also known as: {spotlightComic.alternativeTitles.join(", ")}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <a
                    href={spotlightComic.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center gap-2 transition-colors duration-150 active:scale-[0.98]"
                  >
                    <span>Open Chapter</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>

                  {canEdit && (
                    <button
                      type="button"
                      disabled={incrementingId === spotlightComic.id}
                      onClick={() => handleQuickPlusOne(spotlightComic)}
                      className="min-h-[44px] px-4 py-2.5 rounded-[10px] border border-line-strong bg-subtle hover:bg-canvas text-ink-primary text-sm font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-50 tabular-nums active:scale-[0.98]"
                    >
                      <Plus className="w-4 h-4 text-accent" aria-hidden="true" />
                      <span>
                        {incrementingId === spotlightComic.id
                          ? "Saving..."
                          : `Advance to Ep. ${(parseInt(spotlightComic.episode, 10) || 0) + 1}`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center space-y-3 border border-dashed border-line-strong rounded-[10px]">
              <p className="text-sm font-semibold text-ink-secondary">
                No comics are recorded in your catalog yet.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={onOpenAddComic}
                  className="min-h-[44px] px-4 py-2 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold transition-colors duration-150"
                >
                  Add Your First Comic
                </button>
              )}
            </div>
          )}
        </m.div>

        {/* Archive Summary (Flat hairline rows, no card-in-card, zero NSFW hint for guests) */}
        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 bg-surface/95 border border-line-subtle rounded-[14px] p-5 sm:p-6 shadow-[var(--shadow-sm)] flex flex-col justify-between"
        >
          <div>
            <h2 className="text-lg font-bold text-ink-primary pb-3 border-b border-line-subtle">
              Archive Summary
            </h2>

            <dl className="divide-y divide-line-subtle text-sm mt-1">
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-ink-secondary font-medium">Total comics</dt>
                <dd className="text-lg font-extrabold text-ink-primary tabular-nums">
                  {loading ? "..." : stats.total}
                </dd>
              </div>
              {showNSFW && (
                <>
                  <div className="py-3 flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary font-medium">Standard</dt>
                    <dd className="font-bold text-ink-primary tabular-nums">
                      {loading ? "..." : stats.normalCount}
                    </dd>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary font-medium">18+ tagged</dt>
                    <dd className="font-bold text-ink-primary tabular-nums">
                      {loading ? "..." : stats.nsfwCount}
                    </dd>
                  </div>
                </>
              )}
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-ink-secondary font-medium">Updated (7 days)</dt>
                <dd className="font-bold text-accent tabular-nums">
                  {loading ? "..." : `+${stats.addedWeek}`}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-ink-secondary font-medium">Updated (30 days)</dt>
                <dd className="font-bold text-ink-primary tabular-nums">
                  {loading ? "..." : `+${stats.addedMonth}`}
                </dd>
              </div>
            </dl>
          </div>

          {!canEdit && (
            <div className="mt-4 p-3 rounded-[10px] bg-warning-soft text-warning text-xs font-semibold flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>Guest Mode (View Only): browsing catalog without editing permissions.</span>
            </div>
          )}
        </m.div>
      </section>

      {/* Recent Shelf */}
      {recentShelf.length > 0 && (
        <section aria-labelledby="recent-shelf-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recent-shelf-heading" className="text-xl font-bold text-ink-primary">
              Recently Updated
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("list")}
              className="min-h-[44px] px-3 py-2 rounded-[10px] text-sm font-semibold text-accent hover:bg-accent-soft transition-colors duration-150"
            >
              View all comics
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentShelf.map((comic, idx) => (
              <m.a
                key={comic.id}
                href={comic.link}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group p-3.5 rounded-[12px] border border-line-subtle bg-surface/95 hover:border-accent hover:-translate-y-0.5 transition-[border-color,transform] duration-150 flex items-center gap-3.5"
              >
                <div className="w-14 h-20 rounded-[8px] overflow-hidden border border-line-subtle flex-shrink-0">
                  {comic.thumbnail && !brokenThumbs.has(comic.id) ? (
                    <img
                      src={comic.thumbnail}
                      alt={`${comic.title} cover`}
                      width={56}
                      height={80}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      onError={() => handleMarkBrokenThumb(comic.id)}
                    />
                  ) : (
                    <CoverPlaceholder compact />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-ink-primary truncate group-hover:text-accent transition-colors duration-150">
                      {comic.title}
                    </h3>
                    {showNSFW && comic.isNSFW && (
                      <span className="px-1.5 py-0.5 rounded bg-danger-soft text-danger text-[10px] font-bold flex-shrink-0">
                        18+
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-accent tabular-nums">
                    Episode {comic.episode}
                  </div>
                  <div className="text-xs text-ink-muted">{formatDate(comic.updatedAt)}</div>
                </div>
              </m.a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
