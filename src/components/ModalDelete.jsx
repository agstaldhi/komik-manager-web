import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";

export const ModalDelete = ({ comic, bulkCount = 0, onConfirm, onCancel }) => {
  const isOpen = Boolean(comic) || bulkCount > 0;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-[var(--z-modal)] p-4"
          onClick={onCancel}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-delete-title"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-line-subtle rounded-[14px] p-6 max-w-md w-full shadow-[var(--shadow-md)] text-ink-primary"
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-[10px] bg-danger-soft text-danger flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="modal-delete-title" className="text-lg font-bold text-ink-primary leading-snug">
                  {bulkCount > 0 ? `Delete ${bulkCount} selected comics?` : "Delete comic from archive?"}
                </h2>
                <p className="text-sm text-ink-secondary mt-1 leading-relaxed">
                  {bulkCount > 0
                    ? `${bulkCount} selected comic records will be permanently removed from your database.`
                    : `"${comic?.title}" will be permanently removed and cannot be undone.`}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-4 border-t border-line-subtle">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-line-subtle bg-subtle hover:bg-surface text-ink-primary text-sm font-semibold transition-colors duration-150"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="min-h-[44px] px-5 py-2 rounded-[10px] bg-danger hover:bg-danger-hover text-danger-ink text-sm font-bold transition-colors duration-150 active:scale-[0.98]"
              >
                {bulkCount > 0 ? `Delete ${bulkCount} Comics` : "Delete Comic"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
