import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, BookMarked, Eye, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { AmbientCanvas } from "../components/AmbientCanvas";

export const Login = () => {
  const { signInWithGoogle, signInAsGuest } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError("");
    const result = await signInWithGoogle();
    if (!result.success) {
      setError(result.error || "Failed to sign in with Google.");
    }
    setLoading(false);
  };

  const handleGuestMode = async () => {
    setLoading(true);
    setError("");
    const result = await signInAsGuest();
    if (!result.success) {
      setError(result.error || "Failed to start Guest Mode.");
    }
    setLoading(false);
  };

  return (
    <div className="relative min-h-[100dvh] bg-canvas text-ink-primary flex flex-col">
      <AmbientCanvas />

      <header className="relative z-10 w-full border-b border-line-subtle bg-surface/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-7 h-7 text-ink-primary" />
            <span className="font-display text-lg font-extrabold tracking-tight">Comic Gio</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Intro & Access Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-ink-primary">
                A personal archive to track every comic episode you read.
              </h1>
              <p className="text-base text-ink-secondary leading-relaxed max-w-xl">
                Keep main titles, alternative titles, reading links, and latest episode numbers organized in one fast searchable catalog.
              </p>
            </div>

            <div className="h-2 w-full comic-dot-seam rounded-sm opacity-75" aria-hidden="true" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
                  <ShieldCheck className="w-4 h-4 text-accent flex-shrink-0" aria-hidden="true" />
                  <span>Admin Access (Google)</span>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Add new comics, edit episodes inline in the table, and import or export JSON and CSV backups.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
                  <Eye className="w-4 h-4 text-ink-muted flex-shrink-0" aria-hidden="true" />
                  <span>Guest Mode (View Only)</span>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Browse and search the catalog in read-only mode without modifying any records.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Sign-In Surface */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            aria-labelledby="login-heading"
            className="lg:col-span-5 bg-surface/95 border border-line-subtle rounded-[14px] p-6 sm:p-8 shadow-[var(--shadow-md)] space-y-6"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-line-subtle">
              <div className="w-10 h-10 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
                <BookMarked className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="login-heading" className="text-xl font-bold text-ink-primary">
                  Sign in to Catalog
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Choose how you want to open this session
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-[10px] bg-danger-soft border border-danger text-danger text-sm font-semibold flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full min-h-[48px] px-4 py-3 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink font-bold text-sm flex items-center justify-center gap-3 transition-colors duration-150 active:scale-[0.98] disabled:opacity-50"
              >
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{loading ? "Connecting..." : "Sign in with Google"}</span>
              </button>

              <div className="relative py-2 flex items-center" aria-hidden="true">
                <div className="flex-grow border-t border-line-subtle" />
                <span className="px-3 text-xs font-medium text-ink-muted">or</span>
                <div className="flex-grow border-t border-line-subtle" />
              </div>

              <button
                type="button"
                onClick={handleGuestMode}
                disabled={loading}
                className="w-full min-h-[48px] px-4 py-3 rounded-[10px] border border-line-strong bg-subtle hover:bg-canvas text-ink-primary font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] disabled:opacity-50"
              >
                <Eye className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                <span>Continue as Guest</span>
              </button>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};
