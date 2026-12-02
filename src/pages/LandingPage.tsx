import { ArrowRight, Eye, FileText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { StatusBanner } from "../components/StatusBanner";
import { ClassicResumePreview } from "../features/resumes/ClassicResumePreview";
import { SAMPLE_RESUME_CONTENT, SAMPLE_RESUME_TITLE } from "../features/resumes/sampleResume";

export function LandingPage() {
  const { user, sessionNotice, clearSessionNotice } = useAuth();
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const seeSampleButtonRef = useRef<HTMLButtonElement>(null);

  const createTarget = user ? "/resumes/new" : "/register";

  useEffect(() => {
    if (sampleModalOpen) {
      closeButtonRef.current?.focus();
    }
  }, [sampleModalOpen]);

  useEffect(() => {
    if (!sampleModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSampleModalOpen(false);
        seeSampleButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sampleModalOpen]);

  const closeModal = () => {
    setSampleModalOpen(false);
    seeSampleButtonRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-aubergine text-warm-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <Link
          to="/"
          className="focus-on-dark inline-flex items-center gap-2.5 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-warm-white"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-aubergine">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>ResumeCraft</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-3">
          {user ? (
            <Link
              to="/resumes"
              className="focus-on-dark inline-flex min-h-[44px] items-center rounded-lg border border-warm-white/30 px-4 py-2 text-sm font-semibold text-warm-white hover:bg-warm-white/10"
            >
              My resumes
            </Link>
          ) : (
            <Link
              to="/login"
              className="focus-on-dark inline-flex min-h-[44px] items-center rounded-lg border border-warm-white/30 px-4 py-2 text-sm font-semibold text-warm-white hover:bg-warm-white/10"
            >
              Log in
            </Link>
          )}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:px-8 lg:py-12">
        {sessionNotice ? (
          <div className="mb-6">
            <StatusBanner
              tone="error"
              message={sessionNotice}
              action={
                <button
                  type="button"
                  onClick={clearSessionNotice}
                  className="min-h-[44px] rounded-lg border border-control-border bg-paper px-3 py-1.5 text-xs font-semibold text-aubergine hover:bg-warm-white"
                >
                  Dismiss
                </button>
              }
            />
          </div>
        ) : null}

        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <section className="space-y-6 lg:col-span-6">
            <h1 className="font-[family-name:var(--font-display)] text-[40px] font-bold leading-[1.06] tracking-tight text-warm-white sm:text-[48px] lg:text-[72px]">
              Turn coursework and projects into a clear resume.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-warm-white/85 sm:text-lg">
              Manage tailored versions for each application, see every edit in a live preview, save private drafts, and download a clean A4 PDF.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to={createTarget}
                className="focus-on-dark inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-coral px-5 py-3 text-sm font-semibold text-aubergine hover:bg-coral-hover"
              >
                <span>Create a resume</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                ref={seeSampleButtonRef}
                type="button"
                onClick={() => setSampleModalOpen(true)}
                className="focus-on-dark inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-warm-white/35 bg-transparent px-5 py-3 text-sm font-semibold text-warm-white hover:bg-warm-white/10"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>See a sample</span>
              </button>
            </div>
          </section>

          <section aria-label="Sample student resume" className="lg:col-span-6">
            <div className="rounded-xl bg-coral p-4 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-aubergine">
                <span>Sample · {SAMPLE_RESUME_TITLE}</span>
                <span>Classic · A4</span>
              </div>
              <div className="rounded-lg shadow-sample-paper">
                <ClassicResumePreview content={SAMPLE_RESUME_CONTENT} compact />
              </div>
            </div>
          </section>
        </div>
      </main>

      {sampleModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-aubergine/80 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-dialog-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-divider bg-warm-white text-aubergine shadow-sample-paper"
          >
            <div className="flex items-center justify-between gap-4 border-b border-divider bg-paper px-5 py-4">
              <div>
                <h2 id="sample-dialog-title" className="text-lg font-semibold">
                  Sample resume — {SAMPLE_RESUME_TITLE}
                </h2>
                <p className="text-sm text-muted-ink">
                  Classic single-column template using fictional student data.
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Close sample preview"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-control-border bg-paper text-aubergine hover:bg-warm-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6">
              <ClassicResumePreview content={SAMPLE_RESUME_CONTENT} />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-divider bg-paper px-5 py-3">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[44px] rounded-lg border border-control-border bg-paper px-4 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
              >
                Close
              </button>
              <Link
                to={createTarget}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-aubergine hover:bg-coral-hover"
              >
                <span>Create a resume</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
