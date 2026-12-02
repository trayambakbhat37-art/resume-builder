import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { StatusBanner } from "../components/StatusBanner";
import { ClassicResumePreview } from "../features/resumes/ClassicResumePreview";
import { createEmptyResumeContent } from "../features/resumes/schema";

export function EditorPage() {
  const { resumeId } = useParams<{ resumeId?: string }>();
  const isNew = !resumeId;

  return (
    <div className="min-h-screen bg-warm-white text-aubergine">
      <header className="border-b border-divider bg-paper">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/resumes"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-3 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>My resumes</span>
            </Link>
            <h1 className="text-lg font-bold text-aubergine sm:text-xl">
              {isNew ? "Untitled resume" : `Resume ${resumeId}`}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              className="min-h-[44px] rounded-lg border border-control-border bg-paper px-4 py-2 text-sm font-semibold text-aubergine disabled:opacity-50"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled
              className="min-h-[44px] rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-aubergine disabled:opacity-50"
            >
              Download PDF
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
        <StatusBanner
          tone="info"
          message="Editor sections, live Classic preview, Save draft, and React PDF export will be wired in Phases 3 and 4."
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-divider bg-paper p-5">
            <h2 className="text-base font-semibold text-aubergine">Editor sections (Phase 3)</h2>
            <p className="mt-1 text-sm text-muted-ink">
              Personal information, Professional summary, Education, Skills, and Projects.
            </p>
          </section>

          <section className="rounded-xl border border-divider bg-paper p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-aubergine">Preview</h2>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-ink">Classic</span>
            </div>
            <ClassicResumePreview content={createEmptyResumeContent()} />
          </section>
        </div>
      </main>
    </div>
  );
}
