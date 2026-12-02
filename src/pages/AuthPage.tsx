import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, MailCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../app/AuthContext";
import { StatusBanner } from "../components/StatusBanner";

interface AuthPageProps {
  mode: "login" | "register";
}

interface AuthFormValues {
  email: string;
  password: string;
}

function getSafeReturnPath(state: unknown): string {
  if (!state || typeof state !== "object" || !("from" in state)) {
    return "/resumes";
  }
  const candidate = state.from;
  if (
    typeof candidate === "string" &&
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    candidate !== "/login" &&
    candidate !== "/register"
  ) {
    return candidate;
  }
  return "/resumes";
}

export function AuthPage({ mode }: AuthPageProps) {
  const {
    user,
    initializing,
    isConfigured,
    sessionNotice,
    clearSessionNotice,
    signInWithPassword,
    signUpWithPassword,
    resendConfirmationEmail,
  } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = getSafeReturnPath(location.state);
  const isRegister = mode === "register";

  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [alreadyRegisteredHint, setAlreadyRegisteredHint] = useState(false);
  const [resendState, setResendState] = useState<{
    pending: boolean;
    tone?: "success" | "error";
    message?: string;
  }>({ pending: false });

  const schema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .trim()
          .min(1, "Enter your email address.")
          .email("Enter a valid email address."),
        password: isRegister
          ? z.string().min(6, "Password must be at least 6 characters.")
          : z.string().min(1, "Enter your password."),
      }),
    [isRegister],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    setAuthError(null);
    setConfirmationEmail(null);
    setAlreadyRegisteredHint(false);
    setResendState({ pending: false });
    reset({ email: "", password: "" });
  }, [mode, reset]);

  if (initializing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-12">
        <p role="status" className="text-sm font-medium text-muted-ink">
          Checking your session…
        </p>
      </main>
    );
  }

  if (user) {
    return <Navigate to={returnTo} replace />;
  }

  const onSubmit = async (values: AuthFormValues) => {
    setAuthError(null);
    clearSessionNotice();

    if (isRegister) {
      const result = await signUpWithPassword(values.email, values.password);
      if (!result.ok) {
        setAuthError(result.errorMessage ?? "Unable to create your account.");
        return;
      }
      if (result.requiresEmailConfirmation) {
        setConfirmationEmail(values.email.trim());
        setAlreadyRegisteredHint(Boolean(result.alreadyRegisteredHint));
        return;
      }
      navigate(returnTo, { replace: true });
      return;
    }

    const result = await signInWithPassword(values.email, values.password);
    if (!result.ok) {
      setAuthError(result.errorMessage ?? "Unable to log in.");
      return;
    }
    navigate(returnTo, { replace: true });
  };

  const handleResend = async () => {
    if (!confirmationEmail || resendState.pending) return;
    setResendState({ pending: true });
    const result = await resendConfirmationEmail(confirmationEmail);
    if (result.ok) {
      setResendState({
        pending: false,
        tone: "success",
        message: "Confirmation email sent again. Please check your inbox.",
      });
    } else {
      setResendState({
        pending: false,
        tone: "error",
        message: result.errorMessage ?? "Could not resend confirmation email.",
      });
    }
  };

  const heading = isRegister ? "Create your account" : "Log in to ResumeCraft";
  const submitLabel = isRegister
    ? isSubmitting
      ? "Creating account…"
      : "Create account"
    : isSubmitting
      ? "Logging in…"
      : "Log in";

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
          {confirmationEmail ? (
            <section aria-labelledby="confirm-email-heading" className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-coral/25 text-aubergine">
                <MailCheck className="h-5 w-5" aria-hidden="true" />
              </div>

              <h1 id="confirm-email-heading" className="text-2xl font-bold tracking-tight text-aubergine">
                Check your email
              </h1>

              <p className="text-sm leading-relaxed text-muted-ink">
                We sent a confirmation link to{" "}
                <span className="font-semibold text-aubergine">{confirmationEmail}</span>. Open the
                link to activate your account and return to ResumeCraft.
              </p>

              {alreadyRegisteredHint ? (
                <StatusBanner
                  tone="info"
                  message="If you already registered this email earlier, try logging in or check your inbox for an earlier confirmation link."
                />
              ) : (
                <StatusBanner
                  tone="info"
                  message="Don't see the email? Check your spam or promotions folder before requesting another link."
                />
              )}

              {resendState.message && resendState.tone ? (
                <StatusBanner tone={resendState.tone} message={resendState.message} />
              ) : null}

              <div className="flex flex-col gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
                >
                  Go to Log in
                </Link>

                <button
                  type="button"
                  disabled={resendState.pending}
                  onClick={() => void handleResend()}
                  className="min-h-[44px] rounded-lg border border-control-border bg-paper px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-warm-white disabled:opacity-60"
                >
                  {resendState.pending ? "Sending…" : "Resend confirmation email"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmationEmail(null);
                    setAlreadyRegisteredHint(false);
                    setResendState({ pending: false });
                  }}
                  className="min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium text-muted-ink hover:text-aubergine"
                >
                  Use a different email
                </button>
              </div>
            </section>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-aubergine">{heading}</h1>
              <p className="mt-1.5 text-sm text-muted-ink">
                {isRegister
                  ? "Save multiple private resume drafts and download A4 PDFs."
                  : "Access your saved resumes from your private dashboard."}
              </p>

              {!isConfigured ? (
                <div className="mt-4">
                  <StatusBanner
                    tone="error"
                    message="Supabase environment variables are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server."
                  />
                </div>
              ) : null}

              {sessionNotice ? (
                <div className="mt-4">
                  <StatusBanner tone="info" message={sessionNotice} />
                </div>
              ) : null}

              {authError ? (
                <div className="mt-4">
                  <StatusBanner tone="error" message={authError} />
                </div>
              ) : null}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="auth-email" className="block text-sm font-medium text-aubergine">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    disabled={isSubmitting || !isConfigured}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "auth-email-error" : undefined}
                    {...register("email")}
                    className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-paper px-3 py-2 text-base text-aubergine disabled:opacity-60 ${
                      errors.email ? "border-error" : "border-control-border"
                    }`}
                  />
                  {errors.email ? (
                    <p id="auth-email-error" role="alert" className="mt-1.5 text-sm text-error">
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-sm font-medium text-aubergine">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    disabled={isSubmitting || !isConfigured}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password
                        ? "auth-password-error"
                        : isRegister
                          ? "auth-password-hint"
                          : undefined
                    }
                    {...register("password")}
                    className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-paper px-3 py-2 text-base text-aubergine disabled:opacity-60 ${
                      errors.password ? "border-error" : "border-control-border"
                    }`}
                  />
                  {isRegister && !errors.password ? (
                    <p id="auth-password-hint" className="mt-1.5 text-xs text-muted-ink">
                      Use at least 6 characters.
                    </p>
                  ) : null}
                  {errors.password ? (
                    <p id="auth-password-error" role="alert" className="mt-1.5 text-sm text-error">
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !isConfigured}
                  className="min-h-[44px] w-full rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover disabled:opacity-60"
                >
                  {submitLabel}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-muted-ink">
                {isRegister ? (
                  <>
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      state={location.state}
                      className="font-semibold text-aubergine underline underline-offset-2"
                    >
                      Log in
                    </Link>
                  </>
                ) : (
                  <>
                    New to ResumeCraft?{" "}
                    <Link
                      to="/register"
                      state={location.state}
                      className="font-semibold text-aubergine underline underline-offset-2"
                    >
                      Create an account
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
