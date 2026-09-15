import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import type { ProfileWithRole, AppRole } from "@/types/cofeel";
import { DEMO_ACCOUNTS } from "@/data/demoData";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: ProfileWithRole | null;
  loading: boolean;
  isDemo: boolean;
  sendOtp: (phone: string, password: string) => Promise<{ error: Error | null }>;
  verifyOtp: (phone: string, code: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  enterDemo: (role?: AppRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_STORAGE_KEY = "cofeel:demo-role";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileWithRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  // Keeps the Supabase auth listeners from wiping a restored demo session
  const demoRef = useRef(false);

  const fetchProfile = useCallback(async (userId: string) => {
    const [profileRes, roleRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", userId).single(),
      supabase.from("user_roles").select("role").eq("user_id", userId).limit(1).single(),
    ]);

    if (profileRes.data) {
      setProfile({
        ...profileRes.data,
        role: (roleRes.data?.role || "taloube") as AppRole,
      });
    }
  }, []);

  // Auto-enter demo from URL params ?demo=true&role=xxx, or restore a demo session
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "true") {
      const role = (params.get("role") as AppRole) || "taloube";
      // Clean URL (keep current path)
      const url = new URL(window.location.href);
      url.searchParams.delete("demo");
      url.searchParams.delete("role");
      window.history.replaceState({}, "", url.pathname + url.search);
      enterDemo(role);
      return;
    }
    // Restore demo session on reload / deep link
    try {
      const stored = sessionStorage.getItem(DEMO_STORAGE_KEY) as AppRole | null;
      if (stored) enterDemo(stored);
    } catch { /* storage unavailable */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (demoRef.current && !session) return;
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          setTimeout(() => fetchProfile(session.user.id), 0);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (demoRef.current && !session) { setLoading(false); return; }
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const phoneToEmail = (phone: string): string => {
    const digits = phone.replace(/\D/g, "");
    return `${digits}@cofeel.local`;
  };

  const sendOtp = async (phone: string, password: string) => {
    const email = phoneToEmail(phone);
    // First verify credentials by calling send-otp edge function
    const { data, error } = await supabase.functions.invoke("send-otp", {
      body: { phone, email, password },
    });

    if (error) return { error: new Error(error.message || "Erreur d'envoi du code") };
    if (data?.error) return { error: new Error(data.error) };
    return { error: null };
  };

  const verifyOtp = async (phone: string, code: string, password: string) => {
    const email = phoneToEmail(phone);
    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: { phone, code, email, password },
    });

    if (error) return { error: new Error(error.message || "Erreur de vérification") };
    if (data?.error) return { error: new Error(data.error) };

    // Set session from returned tokens
    if (data?.access_token && data?.refresh_token) {
      const { error: sessionErr } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });
      if (sessionErr) return { error: new Error(sessionErr.message) };
    }

    return { error: null };
  };

  const signOut = async () => {
    if (isDemo) {
      try { sessionStorage.removeItem(DEMO_STORAGE_KEY); } catch { /* noop */ }
      demoRef.current = false;
      setIsDemo(false);
      setUser(null);
      setSession(null);
      setProfile(null);
      return;
    }
    await supabase.auth.signOut();
    setProfile(null);
  };

  const enterDemo = (role: AppRole = "admin") => {
    const account = DEMO_ACCOUNTS.find((a) => a.role === role) || DEMO_ACCOUNTS[0];
    const demoUser = { id: account.userId, email: `${account.userId}@cofeel.local` } as User;
    const demoSession = { access_token: "demo", refresh_token: "demo", user: demoUser } as Session;
    const demoProfile: ProfileWithRole = {
      id: account.profileId,
      user_id: account.userId,
      name: account.name,
      email: `${account.userId}@cofeel.local`,
      phone: "+221770000000",
      avatar: account.avatar,
      active: true,
      group_id: null,
      daara_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      role: account.role,
    };
    demoRef.current = true;
    setUser(demoUser);
    setSession(demoSession);
    setProfile(demoProfile);
    setIsDemo(true);
    setLoading(false);
    try { sessionStorage.setItem(DEMO_STORAGE_KEY, account.role); } catch { /* noop */ }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, isDemo, sendOtp, verifyOtp, signOut, enterDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
