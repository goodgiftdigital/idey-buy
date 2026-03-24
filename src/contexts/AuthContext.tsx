import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  profile: any;
  creditBalance: number;
  signUp: (email: string, password: string, username: string) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshCredits: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [creditBalance, setCreditBalance] = useState(0);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (data) {
      setProfile(data);
      setCreditBalance(data.credit_balance);
    }
  };

  const checkAdmin = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const admin = data?.some((r) => r.role === "admin") ?? false;
    setIsAdmin(admin);
  };

  const claimDailyLogin = async (userId: string) => {
    const today = new Date().toISOString().split("T")[0];
    const { data: existing } = await supabase
      .from("daily_logins")
      .select("id")
      .eq("user_id", userId)
      .eq("login_date", today)
      .maybeSingle();

    if (!existing) {
      const { data: settings } = await supabase
        .from("admin_settings")
        .select("value")
        .eq("key", "daily_login_credits")
        .single();
      const credits = parseInt(settings?.value || "1");

      await supabase.from("daily_logins").insert({
        user_id: userId,
        login_date: today,
        credits_earned: credits,
      });

      await supabase.from("credit_transactions").insert({
        user_id: userId,
        amount: credits,
        type: "daily_login",
        description: "Daily login reward",
      });

      await supabase
        .from("profiles")
        .update({ credit_balance: (profile?.credit_balance || 0) + credits })
        .eq("id", userId);

      await fetchProfile(userId);
    }
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  const refreshCredits = async () => {
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("credit_balance")
        .eq("id", user.id)
        .single();
      if (data) setCreditBalance(data.credit_balance);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id);
            checkAdmin(session.user.id);
            claimDailyLogin(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setIsAdmin(false);
          setCreditBalance(0);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        checkAdmin(session.user.id);
        claimDailyLogin(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, full_name: username },
        emailRedirectTo: window.location.origin,
      },
    });
  };

  const signIn = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setCreditBalance(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user, session, loading, isAdmin, profile, creditBalance,
        signUp, signIn, signOut, refreshProfile, refreshCredits,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
