import { useState, useEffect } from "react";
import { BookOpen, Plus, Trash2, X } from "lucide-react";

export const AddEdit = ({ editingComic, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    mainTitle: "",
    altTitles: [],
    episode: "",
    link: "",
    isNSFW: false,
    thumbnail: "",
  });
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    setPreviewError(false);
    if (editingComic) {
      setFormData({
        mainTitle: editingComic.title || "",
        altTitles: editingComic.alternativeTitles || [],
        episode: editingComic.episode ?? "",
        link: editingComic.link || "",
        isNSFW: editingComic.isNSFW || false,
        thumbnail: editingComic.thumbnail || "",
      });
    } else {
      setFormData({
        mainTitle: "",
        altTitles: [],
        episode: "",
        link: "",
        isNSFW: false,
        thumbnail: "",
      });
    }
  }, [editingComic]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanAltTitles = formData.altTitles
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onSave({
      title: formData.mainTitle.trim(),
      alternativeTitles: cleanAltTitles,
      episode: formData.episode,
      link: formData.link.trim(),
      isNSFW: formData.isNSFW,
      thumbnail: formData.thumbnail.trim(),
    });
  };

  return (
    <div className="w-full p-5 sm:p-7 text-ink-primary">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-line-subtle">
        <h2 id="add-edit-modal-title" className="text-xl sm:text-2xl font-extrabold tracking-tight">
          {editingComic ? "Edit Comic" : "Add Comic"}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close dialog"
          className="touch-target rounded-[10px] border border-line-subtle bg-subtle hover:bg-canvas text-ink-secondary hover:text-ink-primary transition-colors duration-150"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-8 space-y-4">
            <div>
              <label htmlFor="comic-main-title" className="block mb-1.5 text-sm font-semibold text-ink-secondary">
                Main Title
              </label>
              <input
                id="comic-main-title"
                type="text"
                value={formData.mainTitle}
                onChange={(e) => setFormData({ ...formData, mainTitle: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[10px] border border-line-strong bg-canvas text-ink-primary placeholder:text-ink-muted focus:border-accent transition-colors duration-150"
                placeholder="e.g. Solo Leveling"
                required
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-ink-muted">
                Alternative Titles (Optional)
              </span>

              {formData.altTitles.map((altTitle, index) => (
                <div key={index} className="flex items-center gap-2">
                  <label htmlFor={`alt-title-${index}`} className="sr-only">
                    Alternative title #{index + 1}
                  </label>
                  <input
                    id={`alt-title-${index}`}
                    type="text"
                    value={altTitle}
                    onChange={(e) => {
                      const next = [...formData.altTitles];
                      next[index] = e.target.value;
                      setFormData({ ...formData, altTitles: next });
                    }}
                    className="flex-1 min-h-[44px] px-3.5 py-2 text-sm rounded-[10px] border border-line-strong bg-canvas text-ink-primary placeholder:text-ink-muted focus:border-accent transition-colors duration-150"
                    placeholder={`Alternative title #${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = formData.altTitles.filter((_, i) => i !== index);
                      setFormData({ ...formData, altTitles: next });
                    }}
                    aria-label={`Remove alternative title #${index + 1}`}
                    className="touch-target rounded-[10px] border border-danger/40 text-danger hover:bg-danger hover:text-danger-ink transition-colors duration-150"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, altTitles: [...formData.altTitles, ""] })
                }
                className="min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-bold rounded-[10px] border border-line-subtle bg-subtle hover:bg-canvas text-ink-primary transition-colors duration-150"
              >
                <Plus className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Add Alternative Title</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="comic-episode" className="block mb-1.5 text-sm font-semibold text-ink-secondary">
              Last Read Episode
            </label>
            <input
              id="comic-episode"
              type="number"
              min="0"
              value={formData.episode}
              onChange={(e) => setFormData({ ...formData, episode: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[10px] border border-line-strong bg-canvas text-ink-primary placeholder:text-ink-muted focus:border-accent tabular-nums transition-colors duration-150"
              placeholder="e.g. 120"
              required
            />
          </div>

          <div className="md:col-span-12">
            <label htmlFor="comic-link" className="block mb-1.5 text-sm font-semibold text-ink-secondary">
              Reading Link (URL)
            </label>
            <input
              id="comic-link"
              type="url"
              value={formData.link}
              onChange={(e) => setFormData({ ...formData, link: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[10px] border border-line-strong bg-canvas text-ink-primary placeholder:text-ink-muted focus:border-accent transition-colors duration-150"
              placeholder="https://..."
              required
            />
          </div>

          <div className="md:col-span-8">
            <label htmlFor="comic-thumbnail" className="block mb-1.5 text-sm font-semibold text-ink-secondary">
              Cover Image URL (Optional)
            </label>
            <input
              id="comic-thumbnail"
              type="url"
              value={formData.thumbnail}
              onChange={(e) => {
                setPreviewError(false);
                setFormData({ ...formData, thumbnail: e.target.value });
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[10px] border border-line-strong bg-canvas text-ink-primary placeholder:text-ink-muted focus:border-accent transition-colors duration-150"
              placeholder="https://..."
            />
            <p className="text-xs text-ink-muted mt-1.5">
              Leave blank to show the default book placeholder.
            </p>
          </div>

          <div className="md:col-span-4">
            <span className="block mb-1.5 text-sm font-semibold text-ink-secondary">
              Cover Preview
            </span>
            <div className="h-[136px] w-[96px] rounded-[10px] border border-line-subtle bg-subtle flex items-center justify-center overflow-hidden">
              {formData.thumbnail && !previewError ? (
                <img
                  src={formData.thumbnail}
                  alt="Comic cover preview"
                  width={96}
                  height={136}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={() => setPreviewError(true)}
                />
              ) : (
                <div className="text-center p-2 flex flex-col items-center justify-center text-ink-muted">
                  <BookOpen className="w-6 h-6 mb-1" aria-hidden="true" />
                  <span className="text-[11px] font-medium">No cover</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-[12px] border border-danger/30 bg-danger-soft">
          <label htmlFor="comic-nsfw" className="flex items-start gap-3 cursor-pointer select-none">
            <input
              id="comic-nsfw"
              type="checkbox"
              checked={formData.isNSFW}
              onChange={(e) => setFormData({ ...formData, isNSFW: e.target.checked })}
              className="mt-0.5 w-5 h-5 rounded accent-[var(--danger)]"
            />
            <div>
              <div className="font-bold text-sm text-danger">Mark as 18+ Content</div>
              <div className="text-xs text-ink-secondary mt-0.5">
                Tagged titles are visible only to the authenticated admin account.
              </div>
            </div>
          </label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-5 border-t border-line-subtle">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] border border-line-subtle bg-subtle hover:bg-canvas text-sm font-semibold text-ink-primary transition-colors duration-150"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-6 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold transition-colors duration-150 active:scale-[0.98]"
          >
            {editingComic ? "Save Changes" : "Add Comic"}
          </button>
        </div>
      </form>
    </div>
  );
};
