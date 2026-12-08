import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { supabase } from "../supabase/supabase";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        setUser(session.user);
        setIsGuest(session.user.is_anonymous || false);
      } else {
        setUser(null);
        setIsGuest(false);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setUser(session.user);
        setIsGuest(session.user.is_anonymous || false);
      } else {
        setUser(null);
        setIsGuest(false);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error("Error signing in with Google:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const signInAsGuest = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      setUser(data.user);
      setIsGuest(true);
      return { success: true, user: data.user };
    } catch (error) {
      console.error("Error signing in as guest:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setIsGuest(false);
      return { success: true };
    } catch (error) {
      console.error("Error signing out:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
  const isAdmin = !!user && !user.is_anonymous && user.email === adminEmail;

  const value = useMemo(
    () => ({
      user,
      loading,
      isGuest,
      isAuthenticated: isAdmin,
      canEdit: isAdmin,
      showNSFW: isAdmin,
      signInWithGoogle,
      signInAsGuest,
      signOut,
    }),
    [user, loading, isGuest, isAdmin, signInWithGoogle, signInAsGuest, signOut]
  );

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
