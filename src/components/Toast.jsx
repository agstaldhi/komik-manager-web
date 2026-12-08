import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export const Toast = ({ notification, onClose }) => {
  const isError = notification?.type === "error";

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`flex items-center gap-3 px-4 py-3 rounded-[10px] border bg-elevated text-ink-primary shadow-[var(--shadow-md)] max-w-sm ${
            isError ? "border-danger" : "border-accent"
          }`}
        >
          {isError ? (
            <AlertCircle className="w-4 h-4 text-danger flex-shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold leading-snug">{notification.message}</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notification"
              className="ml-1 p-1.5 rounded-[6px] text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors duration-150"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
