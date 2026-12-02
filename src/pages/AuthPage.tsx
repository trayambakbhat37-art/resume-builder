import { FileText } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { StatusBanner } from "../components/StatusBanner";

interface AuthPageProps {
  mode: "login" | "register";
}

export function AuthPage({ mode }: AuthPageProps) {
  const { isConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const isRegister = mode === "register";
  const heading = isRegister ? "Create your account" : "Log in to ResumeCraft";
  const submitLabel = isRegister ? "Create account" : "Log in";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(
      isConfigured
        ? "Phase 0 scaffold active. Authentication actions will be wired in Phase 1."
        : "Supabase environment variables are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local before Phase 1.",
    );
  };

  return (
    <div className="min-h-screen bg-warm-white text-aubergine">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-aubergine"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-aubergine text-coral">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>ResumeCraft</span>
        </Link>
        <Link to="/" className="text-sm font-medium text-muted-ink hover:text-aubergine">
          Back to home
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-8 sm:px-0 sm:py-12">
        <div className="rounded-xl border border-divider bg-paper p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-aubergine">{heading}</h1>
          <p className="mt-1.5 text-sm text-muted-ink">
            {isRegister
              ? "Save multiple private resume drafts and download A4 PDFs."
              : "Access your saved resumes from your private dashboard."}
          </p>

          {!isConfigured ? (
            <div className="mt-4">
              <StatusBanner
                tone="info"
                message="Supabase credentials are not configured locally yet. Copy .env.example to .env.local to connect Auth in Phase 1."
              />
            </div>
          ) : null}

          {notice ? (
            <div className="mt-4">
              <StatusBanner tone="info" message={notice} />
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-aubergine">
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-aubergine">
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] w-full rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
            >
              {submitLabel}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-ink">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-aubergine underline underline-offset-2">
                  Log in
                </Link>
              </>
            ) : (
              <>
                New to ResumeCraft?{" "}
                <Link to="/register" className="font-semibold text-aubergine underline underline-offset-2">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
