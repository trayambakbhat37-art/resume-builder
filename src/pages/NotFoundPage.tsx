import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthContext";

export function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user ? "/resumes" : "/";
  const homeLabel = user ? "Go to My resumes" : "Back to home";

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted-ink">404</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-aubergine">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-muted-ink">
        The page you requested does not exist or may have moved.
      </p>
      <Link
        to={homePath}
        className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
      >
        {homeLabel}
      </Link>
    </main>
  );
}
