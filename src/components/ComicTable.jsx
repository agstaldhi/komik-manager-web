import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Check,
  Edit3,
  ExternalLink,
  Trash2,
} from "lucide-react";

const isRecentlyUpdated = (dateString) => {
  if (!dateString) return false;
  const time = new Date(dateString).getTime();
  return !isNaN(time) && Date.now() - time <= 7 * 24 * 60 * 60 * 1000;
};

export const ComicTable = ({
  comics,
  loading,
  onEdit,
  onDelete,
  onInlineUpdate,
  canEdit,
  sortConfig,
  onSort,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
}) => {
  const tableWrapRef = useRef(null);
  const inlineInputRef = useRef(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState(() => new Set());

  const [editingEpId, setEditingEpId] = useState(null);
  const [editingEpValue, setEditingEpValue] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [savedFlashId, setSavedFlashId] = useState(null);

  const selectedSet = new Set(selectedIds);
  const allVisibleSelected =
    comics.length > 0 && comics.every((comic) => selectedSet.has(comic.id));
  const someVisibleSelected =
    comics.some((comic) => selectedSet.has(comic.id)) && !allVisibleSelected;

  useEffect(() => {
    if (editingEpId && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [editingEpId]);

  const handleTableScroll = (e) => {
    setIsScrolled(e.currentTarget.scrollLeft > 0);
  };

  const startInlineEpisodeEdit = (comic) => {
    if (!canEdit) return;
    setEditingEpId(comic.id);
    setEditingEpValue(String(comic.episode ?? 0));
  };

  const cancelInlineEpisodeEdit = () => {
    setEditingEpId(null);
    setEditingEpValue("");
  };

  const commitInlineEpisodeEdit = async (comic) => {
    if (editingEpId !== comic.id) return;
    const parsed = parseInt(editingEpValue, 10);
    if (isNaN(parsed) || parsed < 0 || parsed === comic.episode) {
      cancelInlineEpisodeEdit();
      return;
    }
    setSavingId(comic.id);
    setEditingEpId(null);
    const res = await onInlineUpdate(comic.id, { episode: parsed });
    setSavingId(null);
    if (res?.success) {
      setSavedFlashId(comic.id);
      setTimeout(() => {
        setSavedFlashId((prev) => (prev === comic.id ? null : prev));
      }, 1800);
    }
  };

  const handleInlineStatusToggle = async (comic) => {
    if (!canEdit) return;
    setSavingId(comic.id);
    const res = await onInlineUpdate(comic.id, { isNSFW: !comic.isNSFW });
    setSavingId(null);
    if (res?.success) {
      setSavedFlashId(comic.id);
      setTimeout(() => {
        setSavedFlashId((prev) => (prev === comic.id ? null : prev));
      }, 1800);
    }
  };

  const renderSortIcon = (key) => {
    if (sortConfig?.key !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />;
    }
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
    );
  };

  const getAriaSort = (key) => {
    if (sortConfig?.key !== key) return "none";
    return sortConfig.direction === "asc" ? "ascending" : "descending";
  };

  return (
    <div
      ref={tableWrapRef}
      onScroll={handleTableScroll}
      className={`table-wrap w-full sm:rounded-[14px] sm:border sm:border-line-subtle sm:bg-surface/95 sm:shadow-[var(--shadow-sm)] ${
        isScrolled ? "is-scrolled" : ""
      }`}
    >
      <table className="responsive-table w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-line-subtle text-xs font-semibold text-ink-muted">
            {canEdit && (
              <th className="col-primary col-sticky-check w-[52px] px-3 py-3 text-center">
                <label className="touch-target mx-auto cursor-pointer" title="Select all visible rows">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someVisibleSelected;
                    }}
                    onChange={(e) => onToggleSelectAll && onToggleSelectAll(e.target.checked)}
                    aria-label="Select all visible comics"
                    className="w-4 h-4 rounded accent-[var(--accent)]"
                  />
                </label>
              </th>
            )}

            <th
              aria-sort={getAriaSort("title")}
              className={`col-primary col-sticky-id col-sticky-edge px-4 py-3 min-w-[260px] ${
                canEdit ? "has-check" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => onSort && onSort("title")}
                className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-xs text-ink-muted hover:text-ink-primary transition-colors duration-150"
              >
                <span>Comic title</span>
                {renderSortIcon("title")}
              </button>
            </th>

            <th
              aria-sort={getAriaSort(canEdit ? "status" : "updatedAt")}
              className="col-primary px-4 py-3 whitespace-nowrap"
            >
              <button
                type="button"
                onClick={() => onSort && onSort(canEdit ? "status" : "updatedAt")}
                className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-xs text-ink-muted hover:text-ink-primary transition-colors duration-150"
              >
                <span>Status</span>
                {renderSortIcon(canEdit ? "status" : "updatedAt")}
              </button>
            </th>

            <th
              aria-sort={getAriaSort("episode")}
              className="col-primary px-4 py-3 text-right whitespace-nowrap"
            >
              <button
                type="button"
                onClick={() => onSort && onSort("episode")}
                className="min-h-[36px] inline-flex items-center justify-end gap-1.5 font-semibold text-xs text-ink-muted hover:text-ink-primary transition-colors duration-150 ml-auto"
              >
                <span>Episode</span>
                {renderSortIcon("episode")}
              </button>
            </th>

            {canEdit && (
              <th className="col-primary px-4 py-3 text-right whitespace-nowrap font-semibold text-xs text-ink-muted">
                Actions
              </th>
            )}
          </tr>
        </thead>

        <tbody className="sm:divide-y sm:divide-line-subtle">
          {loading && comics.length === 0 ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <tr key={`skeleton-${idx}`} className="comic-row-card animate-pulse">
                {canEdit && (
                  <td className="px-3 py-4 w-[52px]">
                    <div className="w-4 h-4 bg-subtle rounded mx-auto" />
                  </td>
                )}
                <td className="px-4 py-4 flex-1 min-w-0">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-16 bg-subtle rounded-[8px] flex-shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-subtle rounded w-2/3" />
                      <div className="h-3 bg-subtle rounded w-1/3" />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="h-6 bg-subtle rounded-[6px] w-14" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-5 bg-subtle rounded w-12 ml-auto" />
                </td>
                {canEdit && (
                  <td className="px-4 py-4">
                    <div className="h-8 bg-subtle rounded w-20 ml-auto" />
                  </td>
                )}
              </tr>
            ))
          ) : (
            comics.map((comic) => {
              const isSelected = selectedSet.has(comic.id);
              const recent = isRecentlyUpdated(comic.updatedAt);
              const isEditingThisEp = editingEpId === comic.id;
              const isSavingThis = savingId === comic.id;
              const isFlashingSaved = savedFlashId === comic.id;

              return (
                <motion.tr
                  key={comic.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className={`comic-row-card transition-colors duration-150 ${
                    isSelected
                      ? "is-selected bg-accent-soft"
                      : "sm:hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {canEdit && (
                    <td className="col-primary col-sticky-check sm:px-3 sm:py-3.5 sm:text-center sm:align-middle order-1 w-auto">
                      <label className="touch-target sm:mx-auto cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect && onToggleSelect(comic.id)}
                          aria-label={`Select ${comic.title}`}
                          className="w-4 h-4 rounded accent-[var(--accent)]"
                        />
                      </label>
                    </td>
                  )}

                  <td
                    className={`col-primary col-sticky-id col-sticky-edge sm:px-4 sm:py-3.5 sm:align-middle order-2 flex-1 min-w-0 ${
                      canEdit ? "has-check" : ""
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-12 h-16 rounded-[8px] overflow-hidden border border-line-subtle bg-subtle flex-shrink-0 flex items-center justify-center">
                        {comic.thumbnail && !brokenThumbs.has(comic.id) ? (
                          <img
                            src={comic.thumbnail}
                            alt={`${comic.title} cover`}
                            width={48}
                            height={64}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            onError={() =>
                              setBrokenThumbs((prev) => {
                                const next = new Set(prev);
                                next.add(comic.id);
                                return next;
                              })
                            }
                          />
                        ) : (
                          <BookOpen className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <a
                          href={comic.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-sm sm:text-[15px] text-ink-primary hover:text-accent transition-colors duration-150 leading-snug break-words"
                        >
                          <span className="break-words">{comic.title}</span>
                          <ExternalLink
                            className="inline w-3.5 h-3.5 ml-1.5 -mt-0.5 text-ink-muted"
                            aria-hidden="true"
                          />
                        </a>

                        {comic.alternativeTitles?.length > 0 && (
                          <p className="text-xs text-ink-muted leading-snug line-clamp-2 sm:line-clamp-1">
                            {comic.alternativeTitles.join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Status Badge (Guests see only Recent / Archived with zero hint of 18+) */}
                  <td className="col-primary sm:px-4 sm:py-3.5 sm:align-middle order-3 w-auto">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canEdit ? (
                        <>
                          <button
                            type="button"
                            onDoubleClick={() => handleInlineStatusToggle(comic)}
                            onClick={(e) => {
                              if (e.detail === 1) return;
                            }}
                            title="Double-click to toggle Safe / 18+"
                            aria-label={`Status for ${comic.title}: ${
                              comic.isNSFW ? "18+" : "Safe"
                            }. Double-click to toggle.`}
                            className={`min-h-[28px] px-2.5 py-0.5 rounded-full text-xs font-bold transition-colors duration-150 ${
                              comic.isNSFW
                                ? "bg-danger-soft text-danger"
                                : "bg-accent-soft text-accent"
                            }`}
                          >
                            {comic.isNSFW ? "18+" : "Safe"}
                          </button>
                          {recent && (
                            <span className="inline-flex items-center min-h-[24px] px-2 py-0.5 rounded-[6px] bg-warning-soft text-warning text-[11px] font-bold">
                              New
                            </span>
                          )}
                        </>
                      ) : (
                        <span
                          className={`inline-flex items-center min-h-[28px] px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            recent
                              ? "bg-accent-soft text-accent"
                              : "bg-subtle text-ink-secondary"
                          }`}
                        >
                          {recent ? "Recent" : "Listed"}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="col-primary sm:px-4 sm:py-3.5 sm:align-middle sm:text-right order-4 w-full sm:w-auto pt-2.5 sm:pt-3.5 border-t sm:border-t-0 border-line-subtle">
                    <div className="flex items-center justify-end gap-2">
                      <div className="flex items-center justify-end gap-2 ml-auto">
                        {isFlashingSaved && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-accent">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Saved</span>
                          </span>
                        )}
                        {isSavingThis && (
                          <span className="text-xs font-medium text-ink-muted">Saving...</span>
                        )}

                        {isEditingThisEp ? (
                          <div className="inline-flex items-center gap-1.5">
                            <label htmlFor={`inline-ep-${comic.id}`} className="sr-only">
                              Episode for {comic.title}
                            </label>
                            <input
                              ref={inlineInputRef}
                              id={`inline-ep-${comic.id}`}
                              type="number"
                              min="0"
                              value={editingEpValue}
                              onChange={(e) => setEditingEpValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  commitInlineEpisodeEdit(comic);
                                } else if (e.key === "Escape") {
                                  e.preventDefault();
                                  cancelInlineEpisodeEdit();
                                }
                              }}
                              onBlur={() => commitInlineEpisodeEdit(comic)}
                              className="w-20 min-h-[38px] px-2.5 py-1 text-right font-bold tabular-nums rounded-[8px] border border-accent bg-canvas text-ink-primary text-sm"
                            />
                          </div>
                        ) : canEdit ? (
                          <button
                            type="button"
                            onDoubleClick={() => startInlineEpisodeEdit(comic)}
                            title="Double-click to edit episode inline"
                            aria-label={`Episode ${comic.episode} for ${comic.title}. Double-click to edit inline.`}
                            className="min-h-[38px] px-2.5 py-1 rounded-[8px] hover:bg-subtle text-right font-bold tabular-nums text-ink-primary transition-colors duration-150 inline-flex items-center gap-1.5"
                          >
                            <span className="sm:hidden text-xs font-medium text-ink-muted">Ep.</span>
                            <span className="text-base sm:text-sm font-extrabold">{comic.episode}</span>
                          </button>
                        ) : (
                          <span className="font-extrabold text-base sm:text-sm text-ink-primary tabular-nums">
                            <span className="sm:hidden text-xs font-medium text-ink-muted mr-1">
                              Ep.
                            </span>
                            {comic.episode}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {canEdit && (
                    <td className="col-primary sm:px-4 sm:py-3.5 sm:align-middle sm:text-right order-6 w-full sm:w-auto pt-2 sm:pt-3.5 border-t sm:border-t-0 border-line-subtle">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startInlineEpisodeEdit(comic)}
                          aria-label={`Quick edit episode for ${comic.title}`}
                          title="Quick edit episode"
                          className="touch-target px-2.5 rounded-[8px] border border-line-subtle bg-subtle hover:bg-canvas text-xs font-bold text-ink-secondary hover:text-accent transition-colors duration-150 sm:hidden"
                        >
                          Edit Ep
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(comic)}
                          aria-label={`Edit ${comic.title}`}
                          title={`Edit ${comic.title}`}
                          className="touch-target rounded-[8px] border border-line-subtle bg-subtle hover:border-accent hover:text-accent text-ink-secondary transition-colors duration-150"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(comic)}
                          aria-label={`Delete ${comic.title}`}
                          title={`Delete ${comic.title}`}
                          className="touch-target rounded-[8px] border border-line-subtle bg-subtle hover:border-danger hover:text-danger text-ink-secondary transition-colors duration-150"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  )}
                </motion.tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
