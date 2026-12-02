import { FileText, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { StatusBanner } from "../components/StatusBanner";
import { deleteResumeById, listResumes } from "../features/resumes/resumesApi";
import type { ResumeSummaryItem } from "../features/resumes/types";

function formatUpdatedDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return "Updated recently";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

export function DashboardPage() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const [resumes, setResumes] = useState<ResumeSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ResumeSummaryItem | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeRequestRef = useRef(0);

  const fetchResumes = useCallback(async () => {
    const requestId = ++activeRequestRef.current;
    setLoading(true);
    setLoadError(null);

    const outcome = await listResumes();
    if (requestId !== activeRequestRef.current) return;

    if (outcome.ok) {
      setResumes(outcome.data);
    } else {
      setLoadError(outcome.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchResumes();
    return () => {
      activeRequestRef.current += 1;
    };
  }, [fetchResumes]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletePending) return;
    const targetId = deleteTarget.id;
    setDeletePending(true);
    setDeleteError(null);

    const outcome = await deleteResumeById(targetId);

    if (outcome.ok) {
      setResumes((prev) => prev.filter((item) => item.id !== outcome.data.id));
      setDeletePending(false);
      setDeleteTarget(null);
      return;
    }

    // Re-query dashboard before reporting final outcome if response was lost or row was already missing.
    const refreshOutcome = await listResumes();
    if (refreshOutcome.ok) {
      setResumes(refreshOutcome.data);
      const stillExists = refreshOutcome.data.some((item) => item.id === targetId);
      if (!stillExists) {
        setDeletePending(false);
        setDeleteTarget(null);
        return;
      }
    }

    setDeletePending(false);
    setDeleteError(outcome.message || "Could not delete this resume. Please try again.");
  };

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
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="min-h-[44px] rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white disabled:opacity-60"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-aubergine sm:text-3xl">
              My resumes
            </h1>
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

        <section aria-label="Saved resumes" className="mt-6">
          {loading ? (
            <div className="rounded-xl border border-divider bg-paper p-8 text-center">
              <p role="status" className="text-sm font-medium text-muted-ink">
                Loading your resumes…
              </p>
            </div>
          ) : loadError ? (
            <StatusBanner
              tone="error"
              title="Could not load resumes"
              message={loadError}
              action={
                <button
                  type="button"
                  onClick={() => void fetchResumes()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              }
            />
          ) : resumes.length === 0 ? (
            <div className="rounded-xl border border-divider bg-paper p-8 text-center">
              <h2 className="text-lg font-semibold text-aubergine">No resumes yet</h2>
              <p className="mt-1.5 text-sm text-muted-ink">
                Start your first student resume with education, skills, and coursework projects.
              </p>
              <Link
                to="/resumes/new"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-coral px-4 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New resume</span>
              </Link>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {resumes.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-divider bg-paper p-5"
                >
                  <div>
                    <h2 className="break-words text-lg font-semibold text-aubergine">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted-ink">
                      Updated {formatUpdatedDate(item.updated_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Link
                      to={`/resumes/${item.id}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(item);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-error/40 bg-paper px-3.5 py-2 text-sm font-semibold text-error hover:bg-error-bg"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? "resume"}"?`}
        description="This permanently removes the resume from your account. This action cannot be undone."
        confirmLabel="Delete resume"
        cancelLabel="Cancel"
        destructive
        pending={deletePending}
        errorMessage={deleteError}
        onCancel={() => {
          if (deletePending) return;
          setDeleteError(null);
          setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
