import { motion } from "framer-motion";
import { cn } from "../lib/utils";

export function NavBar({ items, activeTab, onTabChange, className }) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={cn(
        "fixed bottom-0 inset-x-0 z-[var(--z-header)] border-t border-line-subtle bg-surface/95 backdrop-blur-md px-2 pt-1 pb-[calc(6px+env(safe-area-inset-bottom))]",
        className
      )}
    >
      <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.url;

          return (
            <button
              key={item.url}
              type="button"
              onClick={() => onTabChange && onTabChange(item.url)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative min-h-[46px] px-2 py-1.5 rounded-[10px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-150",
                isActive
                  ? "text-accent font-bold"
                  : "text-ink-muted hover:text-ink-primary hover:bg-subtle"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[10px] bg-accent-soft -z-10"
                />
              )}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-accent"
                />
              )}
              <Icon size={18} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
              <span className="truncate max-w-full">{item.shortName || item.name}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
