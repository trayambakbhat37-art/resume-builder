import { FileText, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { StatusBanner } from "../components/StatusBanner";

export function DashboardPage() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-warm-white text-aubergine">
      <header className="border-b border-divider bg-paper">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link
            to="/resumes"
            className="inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-aubergine"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-aubergine text-coral">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>ResumeCraft</span>
          </Link>

          <div className="flex items-center gap-3">
            {user?.email ? (
              <span className="hidden text-sm text-muted-ink sm:inline">{user.email}</span>
            ) : null}
            <button
              type="button"
              onClick={() => void signOut()}
              className="min-h-[44px] rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-aubergine sm:text-3xl">My resumes</h1>
            <p className="mt-1 text-sm text-muted-ink">
              Create, update, and export tailored versions for your applications.
            </p>
          </div>

          <Link
            to="/resumes/new"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New resume</span>
          </Link>
        </div>

        <div className="mt-6">
          <StatusBanner
            tone="info"
            message="Dashboard CRUD will be connected to public.resumes in Phase 2."
          />
        </div>
      </main>
    </div>
  );
}
