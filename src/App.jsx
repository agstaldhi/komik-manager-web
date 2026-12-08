import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { AnimatePresence, LazyMotion, domMax, m } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Home as HomeIcon,
  Info,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  User,
} from "lucide-react";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useComics } from "./hooks/useComics";
import { Toast } from "./components/Toast";
import { ModalDelete } from "./components/ModalDelete";
import { ModalLogout } from "./components/ModalLogout";
import { BrandMark } from "./components/BrandMark";
import { NavBar } from "./components/NavBar";
import { ThemeToggle } from "./components/ThemeToggle";
import { AmbientCanvas } from "./components/AmbientCanvas";
import { Home } from "./pages/Home";

const Login = lazy(() =>
  import("./pages/Login").then((mod) => ({ default: mod.Login }))
);
const List = lazy(() =>
  import("./pages/List").then((mod) => ({ default: mod.List }))
);
const Settings = lazy(() =>
  import("./pages/Settings").then((mod) => ({ default: mod.Settings }))
);
const About = lazy(() =>
  import("./pages/About").then((mod) => ({ default: mod.About }))
);
const AddEdit = lazy(() =>
  import("./pages/AddEdit").then((mod) => ({ default: mod.AddEdit }))
);

const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, y: -6, transition: { duration: 0.14 } },
};

const NAV_ITEMS = [
  { name: "Home", shortName: "Home", url: "home", icon: HomeIcon },
  { name: "List Comics", shortName: "Comics", url: "list", icon: BookOpen },
  { name: "Settings", shortName: "Settings", url: "settings", icon: SettingsIcon },
  { name: "About", shortName: "About", url: "about", icon: Info },
];

const RouteFallback = () => (
  <div className="py-12 flex items-center justify-center">
    <div className="w-6 h-6 rounded-full border-2 border-line-strong border-t-accent animate-spin" />
  </div>
);

const AppContent = () => {
  const { user, isGuest, canEdit, showNSFW, signOut } = useAuth();
  const {
    comics,
    loading,
    error,
    loadComics,
    addComic,
    updateComic,
    inlineUpdateComic,
    deleteComic,
    bulkDeleteComics,
    bulkUpdateNSFW,
    bulkUpload,
  } = useComics(showNSFW, Boolean(user));

  const [page, setPage] = useState("home");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState([]);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notification, setNotification] = useState(null);

  // Global Add/Edit Modal (usable from Home & List)
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingComic, setEditingComic] = useState(null);

  // Retain List page filter/sort state across tab switches
  const [listSearch, setListSearch] = useState("");
  const [listNsfwFilter, setListNsfwFilter] = useState("all");
  const [listRecentFilter, setListRecentFilter] = useState(false);
  const [listSortConfig, setListSortConfig] = useState({
    key: "title",
    direction: "asc",
  });

  const profileMenuRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showProfileMenu) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowProfileMenu(false);
    };
    const handleClickOutside = (e) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target)
      ) {
        setShowProfileMenu(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showProfileMenu]);

  useEffect(() => {
    if (!isAddEditOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsAddEditOpen(false);
        setEditingComic(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAddEditOpen]);

  const showNotification = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setNotification({ message, type });
    toastTimerRef.current = setTimeout(() => setNotification(null), 3200);
  }, []);

  const clearNotification = useCallback(() => setNotification(null), []);

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const openAddComicModal = useCallback(() => {
    if (!canEdit) return;
    setEditingComic(null);
    setIsAddEditOpen(true);
  }, [canEdit]);

  const openEditComicModal = useCallback(
    (comic) => {
      if (!canEdit) return;
      setEditingComic(comic);
      setIsAddEditOpen(true);
    },
    [canEdit]
  );

  const closeAddEditModal = useCallback(() => {
    setIsAddEditOpen(false);
    setEditingComic(null);
  }, []);

  const handleSave = useCallback(
    async (editingTarget, formData) => {
      if (!canEdit) {
        showNotification("Guest mode cannot add or edit comics.", "error");
        return { success: false, message: "Guest mode disabled" };
      }

      if (!formData.title || formData.episode === "" || !formData.link) {
        showNotification("Title, episode, and link are required.", "error");
        return { success: false, message: "Required fields missing" };
      }

      const payload = {
        title: formData.title,
        alternativeTitles: formData.alternativeTitles || [],
        episode: parseInt(formData.episode, 10),
        link: formData.link,
        isNSFW: formData.isNSFW || false,
        thumbnail: formData.thumbnail || "",
      };

      const result = editingTarget
        ? await updateComic(editingTarget.id, payload)
        : await addComic(payload);

      if (result.success) {
        showNotification(result.message, "success");
        return { success: true };
      }
      showNotification(result.message || "Failed to save comic.", "error");
      return { success: false, message: result.message };
    },
    [canEdit, addComic, updateComic, showNotification]
  );

  const handleModalSave = useCallback(
    async (formData) => {
      const res = await handleSave(editingComic, formData);
      if (res?.success) {
        setIsAddEditOpen(false);
        setEditingComic(null);
      }
    },
    [editingComic, handleSave]
  );

  const handleInlineUpdate = useCallback(
    async (comicId, partialData) => {
      if (!canEdit) {
        showNotification("Guest mode is view-only.", "error");
        return { success: false };
      }
      const result = await inlineUpdateComic(comicId, partialData);
      if (!result.success) {
        showNotification(result.message || "Failed to update comic.", "error");
      }
      return result;
    },
    [canEdit, inlineUpdateComic, showNotification]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!canEdit) {
      showNotification("Guest mode cannot delete comics.", "error");
      return;
    }

    if (bulkDeleteIds.length > 0) {
      const result = await bulkDeleteComics(bulkDeleteIds);
      if (result.success) {
        showNotification(result.message, "success");
      } else {
        showNotification(result.message, "error");
      }
      setBulkDeleteIds([]);
      return;
    }

    if (deleteTarget) {
      const result = await deleteComic(deleteTarget.id);
      if (result.success) {
        showNotification(result.message, "success");
      } else {
        showNotification(result.message, "error");
      }
      setDeleteTarget(null);
    }
  }, [
    canEdit,
    bulkDeleteIds,
    deleteTarget,
    bulkDeleteComics,
    deleteComic,
    showNotification,
  ]);

  const handleCancelDelete = useCallback(() => {
    setDeleteTarget(null);
    setBulkDeleteIds([]);
  }, []);

  const handleBulkToggleNSFW = useCallback(
    async (ids, nextIsNSFW) => {
      if (!canEdit) return { success: false };
      const result = await bulkUpdateNSFW(ids, nextIsNSFW);
      if (result.success) {
        showNotification(result.message, "success");
      } else {
        showNotification(result.message, "error");
      }
      return result;
    },
    [canEdit, bulkUpdateNSFW, showNotification]
  );

  const confirmLogout = useCallback(async () => {
    setShowLogoutModal(false);
    const result = await signOut();
    if (result.success) {
      showNotification("Signed out.", "success");
      setPage("home");
    }
  }, [signOut, showNotification]);

  const accountLabel = useMemo(() => {
    if (!user) return "Guest";
    return isGuest
      ? "Guest"
      : user.user_metadata?.full_name ||
          user.displayName ||
          user.email?.split("@")[0] ||
          "Admin";
  }, [user, isGuest]);

  if (!user) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <Login />
      </Suspense>
    );
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-canvas text-ink-primary">
      <AmbientCanvas />

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Toast Notification */}
      <div className="fixed z-[var(--z-toast)] top-20 right-4 pointer-events-none">
        <div className="pointer-events-auto">
          <Toast notification={notification} onClose={clearNotification} />
        </div>
      </div>

      {/* Delete & Logout Modals */}
      <ModalDelete
        comic={deleteTarget}
        bulkCount={bulkDeleteIds.length}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />

      <ModalLogout
        isOpen={showLogoutModal}
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />

      {/* Shared Add/Edit Modal */}
      <AnimatePresence>
        {isAddEditOpen && (
          <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closeAddEditModal}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />

            <m.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-edit-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-[16px] border border-line-subtle bg-surface shadow-[var(--shadow-md)] z-10"
            >
              <Suspense fallback={<RouteFallback />}>
                <AddEdit
                  editingComic={editingComic}
                  onSave={handleModalSave}
                  onCancel={closeAddEditModal}
                />
              </Suspense>
            </m.div>
          </div>
        )}
      </AnimatePresence>

      {/* Architectural Top Bar */}
      <header className="sticky top-0 z-[var(--z-header)] h-16 border-b border-line-subtle bg-surface/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handlePageChange("home")}
            className="touch-target px-1.5 -ml-1.5 rounded-[10px] flex items-center gap-2.5 text-left hover:bg-subtle transition-colors duration-150"
          >
            <BrandMark className="w-7 h-7 text-ink-primary flex-shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-ink-primary whitespace-nowrap">
              Comic Gio
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = page === item.url;
              return (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => handlePageChange(item.url)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative min-h-[44px] px-4 py-2 rounded-[10px] text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? "text-accent font-bold"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-subtle"
                  }`}
                >
                  {isActive && (
                    <m.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[10px] bg-accent-soft -z-10"
                    />
                  )}
                  {item.name}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                aria-expanded={showProfileMenu}
                aria-haspopup="menu"
                aria-label="User account menu"
                className="touch-target rounded-[10px] border border-line-subtle bg-subtle hover:bg-surface px-3 gap-2 text-xs sm:text-sm font-semibold text-ink-primary transition-colors duration-150"
              >
                <User
                  className="w-4 h-4 text-accent flex-shrink-0"
                  aria-hidden="true"
                />
                <span className="max-w-[84px] sm:max-w-[120px] truncate">
                  {accountLabel}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-150 ${
                    showProfileMenu ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <m.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-56 rounded-[12px] border border-line-subtle bg-elevated p-2 shadow-[var(--shadow-md)] z-50"
                  >
                    <div className="px-3 py-2 border-b border-line-subtle mb-1">
                      <div className="text-xs font-semibold text-ink-muted">
                        Session
                      </div>
                      <div className="text-xs font-bold text-ink-primary truncate mt-0.5">
                        {isGuest ? "Guest (View Only)" : user.email || "Admin"}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowProfileMenu(false);
                        setShowLogoutModal(true);
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-[8px] text-danger hover:bg-danger-soft text-sm font-semibold flex items-center gap-2 transition-colors duration-150"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>{isGuest ? "Exit Guest Mode" : "Sign Out"}</span>
                    </button>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 md:pb-14"
      >
        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-[12px] border border-danger bg-danger-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-danger flex-shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <div className="text-sm font-bold text-danger">
                  Failed to load comics
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadComics}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-danger hover:bg-danger-hover text-danger-ink text-xs font-bold flex items-center justify-center gap-2 transition-colors duration-150 self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait">
            {page === "home" && (
              <m.div key="home" {...pageTransition}>
                <Home
                  comics={comics}
                  loading={loading}
                  error={error}
                  canEdit={canEdit}
                  onRetry={loadComics}
                  onIncrementEpisode={handleInlineUpdate}
                  onOpenAddComic={openAddComicModal}
                  onNavigate={handlePageChange}
                />
              </m.div>
            )}

            {page === "list" && (
              <m.div key="list" {...pageTransition}>
                <List
                  comics={comics}
                  loading={loading}
                  error={error}
                  onRetry={loadComics}
                  onOpenAddComic={openAddComicModal}
                  onOpenEditComic={openEditComicModal}
                  onInlineUpdate={handleInlineUpdate}
                  onDelete={setDeleteTarget}
                  onRequestBulkDelete={setBulkDeleteIds}
                  onBulkToggleNSFW={handleBulkToggleNSFW}
                  canEdit={canEdit}
                  searchQuery={listSearch}
                  setSearchQuery={setListSearch}
                  nsfwFilter={listNsfwFilter}
                  setNsfwFilter={setListNsfwFilter}
                  recentFilter={listRecentFilter}
                  setRecentFilter={setListRecentFilter}
                  sortConfig={listSortConfig}
                  setSortConfig={setListSortConfig}
                />
              </m.div>
            )}

            {page === "settings" && (
              <m.div key="settings" {...pageTransition}>
                <Settings
                  comics={comics}
                  bulkUpload={bulkUpload}
                  showNotification={showNotification}
                />
              </m.div>
            )}

            {page === "about" && (
              <m.div key="about" {...pageTransition}>
                <About />
              </m.div>
            )}
          </AnimatePresence>
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation */}
      <NavBar
        items={NAV_ITEMS}
        activeTab={page}
        onTabChange={handlePageChange}
        className="md:hidden"
      />
    </div>
  );
};

function App() {
  return (
    <LazyMotion features={domMax} strict>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </LazyMotion>
  );
}

export default App;
