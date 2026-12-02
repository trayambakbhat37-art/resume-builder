import type { AuthError, Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export interface AuthActionResult {
  ok: boolean;
  requiresEmailConfirmation?: boolean;
  alreadyRegisteredHint?: boolean;
  errorMessage?: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  initializing: boolean;
  isConfigured: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  signInWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  resendConfirmationEmail: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthErrorMessage(error: AuthError | Error | unknown, fallback: string): string {
  if (!error || typeof error !== "object") return fallback;
  const message = "message" in error && typeof error.message === "string" ? error.message : "";
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Your email address is not confirmed yet. Check your inbox for the confirmation link before logging in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Log in instead.";
  }
  if (lower.includes("password should be at least")) {
    return "Password must be at least 6 characters long.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Too many attempts right now. Please wait a moment and try again.";
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Unable to reach the authentication service. Check your internet connection and try again.";
  }
  return message || fallback;
}

function readAuthCallbackError(): string | null {
  if (typeof window === "undefined") return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
  const hashParams = new URLSearchParams(hashRaw);

  const errorDesc =
    searchParams.get("error_description") ?? hashParams.get("error_description");
  if (!errorDesc) return null;

  const cleanUrl = `${window.location.pathname}`;
  window.history.replaceState({}, "", cleanUrl);
  return errorDesc;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState<boolean>(isSupabaseConfigured);
  const [sessionNotice, setSessionNotice] = useState<string | null>(() =>
    readAuthCallbackError(),
  );
  const hadActiveSessionRef = useRef(false);
  const explicitSignOutRef = useRef(false);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setInitializing(false);
      return;
    }

    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSession(null);
          hadActiveSessionRef.current = false;
          setSessionNotice("Could not restore your previous session. Please log in again.");
        } else {
          setSession(data.session ?? null);
          hadActiveSessionRef.current = Boolean(data.session);
        }
        setInitializing(false);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        hadActiveSessionRef.current = false;
        setInitializing(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      const wasSignedIn = hadActiveSessionRef.current;
      hadActiveSessionRef.current = Boolean(nextSession);
      setSession(nextSession);
      setInitializing(false);

      if (event === "SIGNED_OUT") {
        if (!explicitSignOutRef.current && wasSignedIn) {
          setSessionNotice("Your session expired or was signed out. Log in to continue.");
        }
        explicitSignOutRef.current = false;
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        explicitSignOutRef.current = false;
        setSessionNotice(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          errorMessage:
            "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.",
        };
      }

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          return {
            ok: false,
            errorMessage: mapAuthErrorMessage(error, "Unable to log in. Please try again."),
          };
        }

        if (!data.session) {
          return {
            ok: false,
            errorMessage: "No active session was returned. Please try logging in again.",
          };
        }

        setSession(data.session);
        hadActiveSessionRef.current = true;
        setSessionNotice(null);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          errorMessage: mapAuthErrorMessage(error, "Unable to reach the authentication service."),
        };
      }
    },
    [],
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          errorMessage:
            "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.",
        };
      }

      try {
        const emailRedirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo,
          },
        });

        if (error) {
          return {
            ok: false,
            errorMessage: mapAuthErrorMessage(
              error,
              "Unable to create your account. Please try again.",
            ),
          };
        }

        if (data.session) {
          setSession(data.session);
          hadActiveSessionRef.current = true;
          setSessionNotice(null);
          return { ok: true, requiresEmailConfirmation: false };
        }

        // Supabase returns a user with empty identities if the email already exists while confirmation is enabled.
        const alreadyRegisteredHint =
          Boolean(data.user) &&
          Array.isArray(data.user?.identities) &&
          data.user.identities.length === 0;

        return {
          ok: true,
          requiresEmailConfirmation: true,
          alreadyRegisteredHint,
        };
      } catch (error) {
        return {
          ok: false,
          errorMessage: mapAuthErrorMessage(error, "Unable to reach the authentication service."),
        };
      }
    },
    [],
  );

  const resendConfirmationEmail = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          errorMessage: "Supabase is not configured.",
        };
      }

      try {
        const emailRedirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;

        const { error } = await supabase.auth.resend({
          type: "signup",
          email: email.trim(),
          options: { emailRedirectTo },
        });

        if (error) {
          return {
            ok: false,
            errorMessage: mapAuthErrorMessage(
              error,
              "Could not resend the confirmation email. Please wait a moment and try again.",
            ),
          };
        }

        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          errorMessage: mapAuthErrorMessage(error, "Unable to resend confirmation email."),
        };
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    explicitSignOutRef.current = true;
    hadActiveSessionRef.current = false;
    setSession(null);
    setSessionNotice(null);

    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // Local session state is already cleared; private routes redirect to /login.
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        initializing,
        isConfigured: isSupabaseConfigured,
        sessionNotice,
        clearSessionNotice,
        signInWithPassword,
        signUpWithPassword,
        resendConfirmationEmail,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
