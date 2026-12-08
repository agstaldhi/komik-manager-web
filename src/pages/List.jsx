import { useState, useMemo, useEffect, useRef, useDeferredValue, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "framer-motion";
import {
  BookOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { ComicTable } from "../components/ComicTable";

const BATCH_SIZE = 25;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const titleCollator = new Intl.Collator(undefined, { sensitivity: "base" });

const getUpdatedAtMs = (comic) => {
  if (typeof comic.updatedAtMs === "number") return comic.updatedAtMs;
  if (!comic.updatedAt) return 0;
  const parsed = Date.parse(comic.updatedAt);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const getSearchText = (comic) => {
  if (typeof comic.searchText === "string") return comic.searchText;
  return [comic.title || "", ...(comic.alternativeTitles || []), comic.link || ""]
    .join("\u0000")
    .toLowerCase();
};

export const List = ({
  comics,
  loading,
  error,
  onRetry,
  onOpenAddComic,
  onOpenEditComic,
  onInlineUpdate,
  onDelete,
  onRequestBulkDelete,
  onBulkToggleNSFW,
  canEdit,
  searchQuery: propSearchQuery,
  setSearchQuery: propSetSearchQuery,
  nsfwFilter: propNsfwFilter,
  setNsfwFilter: propSetNsfwFilter,
  recentFilter: propRecentFilter,
  setRecentFilter: propSetRecentFilter,
  sortConfig: propSortConfig,
  setSortConfig: propSetSortConfig,
}) => {
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const [localNsfwFilter, setLocalNsfwFilter] = useState("all");
  const [localRecentFilter, setLocalRecentFilter] = useState(false);
  const [localSortConfig, setLocalSortConfig] = useState({ key: "title", direction: "asc" });

  const searchQuery = propSearchQuery !== undefined ? propSearchQuery : localSearchQuery;
  const setSearchQuery = propSetSearchQuery !== undefined ? propSetSearchQuery : setLocalSearchQuery;
  const nsfwFilter = propNsfwFilter !== undefined ? propNsfwFilter : localNsfwFilter;
  const setNsfwFilter = propSetNsfwFilter !== undefined ? propSetNsfwFilter : setLocalNsfwFilter;
  const recentFilter = propRecentFilter !== undefined ? propRecentFilter : localRecentFilter;
  const setRecentFilter = propSetRecentFilter !== undefined ? propSetRecentFilter : setLocalRecentFilter;
  const sortConfig = propSortConfig !== undefined ? propSortConfig : localSortConfig;
  const setSortConfig = propSetSortConfig !== undefined ? propSetSortConfig : setLocalSortConfig;

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  const loadMoreRef = useRef(null);

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.length === 0) return prev;
      const validIds = new Set(comics.map((c) => c.id));
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [comics]);

  useEffect(() => {
    if (!isFilterSheetOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsFilterSheetOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFilterSheetOpen]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [deferredSearchQuery, nsfwFilter, recentFilter, sortConfig]);

  const handleSort = useCallback(
    (key) => {
      const direction =
        sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
      setSortConfig({ key, direction });
    },
    [sortConfig.key, sortConfig.direction, setSortConfig]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setNsfwFilter("all");
    setRecentFilter(false);
  }, [setSearchQuery, setNsfwFilter, setRecentFilter]);

  const filteredComics = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const oneWeekAgo = Date.now() - SEVEN_DAYS_MS;

    const filtered = comics.filter((comic) => {
      if (q && !getSearchText(comic).includes(q)) {
        return false;
      }

      if (canEdit) {
        if (nsfwFilter === "safe" && comic.isNSFW) return false;
        if (nsfwFilter === "nsfw" && !comic.isNSFW) return false;
      }

      if (recentFilter && getUpdatedAtMs(comic) < oneWeekAgo) {
        return false;
      }

      return true;
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const dir = sortConfig.direction === "asc" ? 1 : -1;
        if (sortConfig.key === "title") {
          return titleCollator.compare(a.title || "", b.title || "") * dir;
        }
        if (sortConfig.key === "episode") {
          return ((a.episode || 0) - (b.episode || 0)) * dir;
        }
        if (sortConfig.key === "status" && canEdit) {
          return ((a.isNSFW ? 1 : 0) - (b.isNSFW ? 1 : 0)) * dir;
        }
        if (sortConfig.key === "updatedAt" || sortConfig.key === "status") {
          return (getUpdatedAtMs(a) - getUpdatedAtMs(b)) * dir;
        }
        return 0;
      });
    }

    return filtered;
  }, [comics, deferredSearchQuery, nsfwFilter, recentFilter, sortConfig, canEdit]);

  const visibleComics = useMemo(() => {
    return filteredComics.slice(0, visibleCount);
  }, [filteredComics, visibleCount]);

  const hasMore = visibleCount < filteredComics.length;

  useEffect(() => {
    if (!hasMore || loading) return;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredComics.length));
        }
      },
      { rootMargin: "180px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, filteredComics.length]);

  const handleToggleSelect = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleSelectAll = useCallback(
    (checked) => {
      if (checked) {
        setSelectedIds(visibleComics.map((c) => c.id));
      } else {
        setSelectedIds([]);
      }
    },
    [visibleComics]
  );

  const activeFilterCount =
    (canEdit && nsfwFilter !== "all" ? 1 : 0) + (recentFilter ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Page Heading & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line-subtle">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink-primary">
            Comic Catalog
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            {canEdit
              ? "Double-click an episode number or status badge to update it inline."
              : "Search the catalog and open reading links directly."}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={onOpenAddComic}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] self-start sm:self-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            <span>Add Comic</span>
          </button>
        )}
      </div>

      {/* Guest Mode Notice (Zero mention of 18+/NSFW) */}
      {!canEdit && (
        <div className="p-3.5 rounded-[12px] border border-warning/35 bg-warning-soft flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-ink-primary">
            <span className="font-bold text-warning">Guest Mode (View Only): </span>
            <span>Adding, editing, and deleting comics are disabled in this session.</span>
          </div>
        </div>
      )}

      {/* Smart Toolbar (Sticky on mobile where thead is hidden; static on tablet/desktop) */}
      <section
        aria-label="Comic search and filters"
        className="sticky top-16 sm:static z-[var(--z-sticky-head)] -mx-4 px-4 sm:mx-0 sm:px-4 py-3 bg-canvas/95 sm:bg-surface/95 backdrop-blur-md sm:backdrop-blur-none sm:border sm:border-line-subtle sm:rounded-[14px] sm:shadow-[var(--shadow-sm)] space-y-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="comic-search-input" className="sr-only">
              Search comics by title or alternative title
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="comic-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search comic title or alternative title..."
              className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-[10px] border border-line-strong bg-canvas text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent transition-colors duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="touch-target absolute right-0 top-1/2 -translate-y-1/2 rounded-[10px] text-ink-muted hover:text-ink-primary"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterSheetOpen(true)}
            aria-label="Open comic filters"
            className={`sm:hidden touch-target px-3.5 rounded-[10px] border text-xs font-bold gap-1.5 transition-colors duration-150 ${
              activeFilterCount > 0
                ? "border-accent bg-accent-soft text-accent"
                : "border-line-strong bg-surface text-ink-primary"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-accent text-accent-ink text-[10px] tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Desktop & Tablet Filter Chips + Match Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            {canEdit &&
              [
                { id: "all", label: "All Status" },
                { id: "safe", label: "Safe" },
                { id: "nsfw", label: "18+" },
              ].map((chip) => {
                const isSelected = nsfwFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setNsfwFilter(chip.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors duration-150 ${
                      isSelected
                        ? chip.id === "nsfw"
                          ? "border-danger bg-danger-soft text-danger"
                          : "border-accent bg-accent-soft text-accent"
                        : "border-line-subtle bg-subtle text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

            {!canEdit && (
              <button
                type="button"
                onClick={() => setRecentFilter(false)}
                aria-pressed={!recentFilter}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors duration-150 ${
                  !recentFilter
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line-subtle bg-subtle text-ink-secondary hover:text-ink-primary"
                }`}
              >
                All Comics
              </button>
            )}

            <button
              type="button"
              onClick={() => setRecentFilter((prev) => !prev)}
              aria-pressed={recentFilter}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors duration-150 ${
                recentFilter
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line-subtle bg-subtle text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Updated (7 days)
            </button>

            {(activeFilterCount > 0 || searchQuery) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold text-ink-muted hover:text-ink-primary inline-flex items-center gap-1 transition-colors duration-150"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="text-xs font-semibold text-ink-muted tabular-nums ml-auto">
            {searchQuery || activeFilterCount > 0
              ? `${filteredComics.length} matching of ${comics.length} comics`
              : `${comics.length} comics recorded`}
          </div>
        </div>
      </section>

      {/* Table / Empty / Error Area */}
      {error && comics.length === 0 ? (
        <div className="bg-surface/95 border border-line-subtle rounded-[14px] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-ink-secondary">
            Unable to fetch comics from the server.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center gap-2 transition-colors duration-150"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredComics.length > 0 || loading ? (
        <div className="space-y-4">
          <ComicTable
            comics={visibleComics}
            loading={loading}
            onEdit={onOpenEditComic}
            onDelete={onDelete}
            onInlineUpdate={onInlineUpdate}
            canEdit={canEdit}
            sortConfig={sortConfig}
            onSort={handleSort}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
          />

          {!loading && filteredComics.length > 0 && (
            <div className="pt-2 flex flex-col items-center gap-3">
              <div ref={loadMoreRef} className="h-2 w-full" aria-hidden="true" />
              <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 px-1">
                <p className="text-xs font-semibold text-ink-muted tabular-nums">
                  Showing 1–{visibleComics.length} of {filteredComics.length} comics
                </p>

                {hasMore && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredComics.length))
                    }
                    className="min-h-[44px] px-5 py-2 rounded-[10px] border border-line-strong bg-surface hover:bg-subtle text-xs font-bold text-ink-primary transition-colors duration-150"
                  >
                    Load {Math.min(BATCH_SIZE, filteredComics.length - visibleComics.length)} more
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-surface/95 border border-dashed border-line-strong rounded-[14px] p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-[12px] bg-subtle text-ink-muted flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink-primary">
              {searchQuery || activeFilterCount > 0
                ? "No matching comics found"
                : "No comics recorded yet"}
            </h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              {searchQuery || activeFilterCount > 0
                ? "Try adjusting your search query or clearing active filters."
                : "Add your first comic to begin tracking your reading progress."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {(searchQuery || activeFilterCount > 0) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-5 py-2.5 rounded-[10px] border border-line-strong bg-subtle hover:bg-canvas text-sm font-bold text-ink-primary transition-colors duration-150"
              >
                Reset Search &amp; Filters
              </button>
            )}
            {canEdit && !searchQuery && activeFilterCount === 0 && (
              <button
                type="button"
                onClick={onOpenAddComic}
                className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center gap-2 transition-colors duration-150"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Comic</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar & Mobile Filter Bottom Sheet (Portaled to document.body to sit above NavBar) */}
      {typeof document !== "undefined" &&
        createPortal(
          <>
            <AnimatePresence>
              {canEdit && selectedIds.length > 0 && (
                <m.div
                  role="region"
                  aria-label="Bulk actions for selected comics"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="bulk-action-bar flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[6px] bg-accent text-accent-ink text-xs font-extrabold tabular-nums">
                      {selectedIds.length} selected
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onBulkToggleNSFW(selectedIds, false);
                        if (res?.success) setSelectedIds([]);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-[8px] bg-surface/15 hover:bg-surface/25 text-xs font-bold transition-colors duration-150"
                    >
                      Mark Safe
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onBulkToggleNSFW(selectedIds, true);
                        if (res?.success) setSelectedIds([]);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-[8px] bg-surface/15 hover:bg-surface/25 text-xs font-bold transition-colors duration-150"
                    >
                      Mark 18+
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestBulkDelete(selectedIds)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-[8px] bg-danger hover:bg-danger-hover text-danger-ink text-xs font-bold inline-flex items-center gap-1.5 transition-colors duration-150"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      aria-label="Clear selection"
                      className="touch-target rounded-[8px] hover:bg-surface/15 transition-colors duration-150"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </m.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isFilterSheetOpen && (
                <div className="fixed inset-0 z-[var(--z-sheet)] flex items-end sm:hidden">
                  <m.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => setIsFilterSheetOpen(false)}
                    className="absolute inset-0 bg-black/55"
                  />

                  <m.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="filter-sheet-title"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full rounded-t-[18px] border-t border-line-subtle bg-surface p-5 pb-[calc(20px+env(safe-area-inset-bottom))] space-y-5 shadow-[var(--shadow-md)] z-10"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-line-subtle">
                      <h2 id="filter-sheet-title" className="text-lg font-bold text-ink-primary">
                        Filter &amp; Sort
                      </h2>
                      <button
                        type="button"
                        onClick={() => setIsFilterSheetOpen(false)}
                        aria-label="Close filter sheet"
                        className="touch-target rounded-[10px] text-ink-muted hover:text-ink-primary"
                      >
                        <X className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>

                    {canEdit && (
                      <div className="space-y-2">
                        <span className="block text-xs font-semibold text-ink-muted">Content Status</span>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: "all", label: "All" },
                            { id: "safe", label: "Safe" },
                            { id: "nsfw", label: "18+" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setNsfwFilter(opt.id)}
                              className={`min-h-[44px] rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                                nsfwFilter === opt.id
                                  ? "border-accent bg-accent-soft text-accent"
                                  : "border-line-subtle bg-subtle text-ink-secondary"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-ink-muted">Update Window</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRecentFilter(false)}
                          className={`min-h-[44px] rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                            !recentFilter
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line-subtle bg-subtle text-ink-secondary"
                          }`}
                        >
                          All Time
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecentFilter(true)}
                          className={`min-h-[44px] rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                            recentFilter
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line-subtle bg-subtle text-ink-secondary"
                          }`}
                        >
                          Last 7 Days
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-ink-muted">Sort Order</span>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: "title", direction: "asc", label: "Title A-Z" },
                          { key: "episode", direction: "desc", label: "Highest Episode" },
                          { key: "updatedAt", direction: "desc", label: "Recently Updated" },
                          { key: "title", direction: "desc", label: "Title Z-A" },
                        ].map((s) => {
                          const active =
                            sortConfig.key === s.key && sortConfig.direction === s.direction;
                          return (
                            <button
                              key={s.label}
                              type="button"
                              onClick={() => setSortConfig({ key: s.key, direction: s.direction })}
                              className={`min-h-[44px] px-3 rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                                active
                                  ? "border-accent bg-accent-soft text-accent"
                                  : "border-line-subtle bg-subtle text-ink-secondary"
                              }`}
                            >
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleResetFilters();
                          setIsFilterSheetOpen(false);
                        }}
                        className="min-h-[44px] px-4 rounded-[10px] border border-line-strong bg-subtle text-xs font-bold text-ink-primary"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFilterSheetOpen(false)}
                        className="flex-1 min-h-[44px] rounded-[10px] bg-accent text-accent-ink text-sm font-bold"
                      >
                        Apply ({filteredComics.length})
                      </button>
                    </div>
                  </m.div>
                </div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )}
    </div>
  );
};
