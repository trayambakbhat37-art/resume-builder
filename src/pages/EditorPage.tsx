import { ArrowLeft, Download, Eye, PencilLine, RefreshCw, Save } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { StatusBanner } from "../components/StatusBanner";
import { ClassicResumePreview } from "../features/resumes/ClassicResumePreview";
import { EditorSections, type EditorFormValues } from "../features/resumes/EditorSections";
import {
  createResume,
  getResumeById,
  isValidUuid,
  updateResume,
} from "../features/resumes/resumesApi";
import {
  createEmptyResumeContent,
  exportRequirementsSchema,
  parseSkillsInput,
  resumeTitleSchema,
} from "../features/resumes/schema";
import type { ResumeContent, ResumeRecord, ResumeTemplate } from "../features/resumes/types";

type LoadState =
  | { status: "ready" }
  | { status: "loading" }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; savedAt: string }
  | { status: "error"; message: string };

type PdfState =
  | { status: "idle" }
  | { status: "preparing" }
  | { status: "error"; message: string };

function createDefaultFormValues(): EditorFormValues {
  const empty = createEmptyResumeContent();
  return {
    title: "Untitled resume",
    template: "classic",
    personalInfo: empty.personalInfo,
    summary: empty.summary,
    education: empty.education,
    skillsText: "",
    projects: empty.projects,
  };
}

function recordToFormValues(record: ResumeRecord): EditorFormValues {
  return {
    title: record.title,
    template: record.template,
    personalInfo: record.content.personalInfo,
    summary: record.content.summary,
    education: record.content.education,
    skillsText: record.content.skills.join(", "),
    projects: record.content.projects,
  };
}

function toResumeContent(values: EditorFormValues): ResumeContent {
  return {
    personalInfo: {
      fullName: values.personalInfo?.fullName ?? "",
      email: values.personalInfo?.email ?? "",
      phone: values.personalInfo?.phone ?? "",
      location: values.personalInfo?.location ?? "",
      portfolioUrl: values.personalInfo?.portfolioUrl ?? "",
    },
    summary: values.summary ?? "",
    education: (values.education ?? []).map((entry) => ({
      id: entry.id,
      institution: entry.institution ?? "",
      degree: entry.degree ?? "",
      graduationYear: entry.graduationYear ?? "",
    })),
    skills: parseSkillsInput(values.skillsText ?? ""),
    projects: (values.projects ?? []).map((entry) => ({
      id: entry.id,
      name: entry.name ?? "",
      description: entry.description ?? "",
      url: entry.url ?? "",
    })),
  };
}

function serializeDraft(title: string, template: ResumeTemplate, content: ResumeContent): string {
  return JSON.stringify({
    title: title.trim(),
    template,
    content,
  });
}

export function EditorPage() {
  const { resumeId } = useParams<{ resumeId: string }>();
  const navigate = useNavigate();

  const isNewRoute = resumeId === "new";

  const [draftId, setDraftId] = useState<string>(() =>
    !isNewRoute && resumeId && isValidUuid(resumeId) ? resumeId : crypto.randomUUID(),
  );
  const [isPersisted, setIsPersisted] = useState<boolean>(false);

  const [loadState, setLoadState] = useState<LoadState>(() =>
    isNewRoute ? { status: "ready" } : { status: "loading" },
  );
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  const [pdfState, setPdfState] = useState<PdfState>({ status: "idle" });
  const [titleError, setTitleError] = useState<string | null>(null);
  const [exportErrors, setExportErrors] = useState<{ fullName?: string; email?: string }>({});
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  const defaultValues = useMemo(() => createDefaultFormValues(), []);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>(() =>
    serializeDraft(defaultValues.title, defaultValues.template, toResumeContent(defaultValues)),
  );

  const {
    register,
    control,
    reset,
    getValues,
    formState: { errors },
  } = useForm<EditorFormValues>({
    defaultValues,
  });

  const watchedValues = useWatch({ control }) as EditorFormValues;
  const liveContent = useMemo(
    () => toResumeContent(watchedValues ?? defaultValues),
    [watchedValues, defaultValues],
  );
  const liveTitle = watchedValues?.title ?? "Untitled resume";
  const liveTemplate: ResumeTemplate = watchedValues?.template ?? "classic";

  const currentSnapshot = useMemo(
    () => serializeDraft(liveTitle, liveTemplate, liveContent),
    [liveTitle, liveTemplate, liveContent],
  );
  const hasUnsavedChanges = currentSnapshot !== lastSavedSnapshot;

  const loadedIdRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);
  const allowFirstSaveNavRef = useRef(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      loadState.status === "ready" &&
      hasUnsavedChanges &&
      !allowFirstSaveNavRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!hasUnsavedChanges || loadState.status !== "ready") return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges, loadState.status]);

  const loadExistingResume = useCallback(
    async (id: string) => {
      const seq = ++requestSeqRef.current;
      setLoadState({ status: "loading" });

      const outcome = await getResumeById(id);
      if (seq !== requestSeqRef.current) return;

      if (!outcome.ok) {
        if (outcome.kind === "unavailable") {
          setLoadState({ status: "unavailable", message: outcome.message });
        } else {
          setLoadState({ status: "error", message: outcome.message });
        }
        return;
      }

      const record = outcome.data;
      const formValues = recordToFormValues(record);
      loadedIdRef.current = record.id;
      setDraftId(record.id);
      setIsPersisted(true);
      reset(formValues);
      setLastSavedSnapshot(
        serializeDraft(record.title, record.template, toResumeContent(formValues)),
      );
      setSaveState({ status: "idle" });
      setPdfState({ status: "idle" });
      setTitleError(null);
      setExportErrors({});
      setLoadState({ status: "ready" });
    },
    [reset],
  );

  useEffect(() => {
    if (!resumeId || resumeId === "new") {
      loadedIdRef.current = null;
      const fresh = createDefaultFormValues();
      setDraftId(crypto.randomUUID());
      setIsPersisted(false);
      reset(fresh);
      setLastSavedSnapshot(serializeDraft(fresh.title, fresh.template, toResumeContent(fresh)));
      setSaveState({ status: "idle" });
      setPdfState({ status: "idle" });
      setTitleError(null);
      setExportErrors({});
      setLoadState({ status: "ready" });
      return;
    }

    if (loadedIdRef.current === resumeId) {
      allowFirstSaveNavRef.current = false;
      return;
    }

    void loadExistingResume(resumeId);
  }, [resumeId, loadExistingResume, reset]);

  const handleSave = async () => {
    if (saveState.status === "saving" || loadState.status !== "ready") return;

    const latestValues = getValues();
    const titleCheck = resumeTitleSchema.safeParse(latestValues.title);
    if (!titleCheck.success) {
      setTitleError(titleCheck.error.issues[0]?.message ?? "Enter a resume title.");
      setMobileTab("edit");
      document.getElementById("resume-title")?.focus();
      return;
    }
    setTitleError(null);

    const trimmedTitle = titleCheck.data;
    const contentSnapshot = toResumeContent(latestValues);
    const submittedSnapshot = serializeDraft(trimmedTitle, latestValues.template, contentSnapshot);

    setSaveState({ status: "saving" });

    const payload = {
      id: draftId,
      title: trimmedTitle,
      template: latestValues.template,
      content: contentSnapshot,
    };

    const outcome = isPersisted ? await updateResume(payload) : await createResume(payload);

    if (!outcome.ok) {
      if (outcome.kind === "unavailable") {
        setLoadState({ status: "unavailable", message: outcome.message });
        setSaveState({ status: "idle" });
      } else {
        setSaveState({ status: "error", message: outcome.message });
      }
      return;
    }

    const saved = outcome.data;
    loadedIdRef.current = saved.id;
    setIsPersisted(true);
    setLastSavedSnapshot(submittedSnapshot);
    setSaveState({ status: "saved", savedAt: saved.updated_at });

    if (resumeId !== saved.id) {
      allowFirstSaveNavRef.current = true;
      navigate(`/resumes/${saved.id}`, { replace: true });
    }
  };

  const handleDownloadPdf = async () => {
    if (pdfState.status === "preparing" || loadState.status !== "ready") return;

    const latestValues = getValues();
    const contentSnapshot = toResumeContent(latestValues);
    const validation = exportRequirementsSchema.safeParse({
      personalInfo: contentSnapshot.personalInfo,
    });

    if (!validation.success) {
      const nextErrors: { fullName?: string; email?: string } = {};
      for (const issue of validation.error.issues) {
        const field = issue.path[1];
        if (field === "fullName" && !nextErrors.fullName) {
          nextErrors.fullName = issue.message;
        }
        if (field === "email" && !nextErrors.email) {
          nextErrors.email = issue.message;
        }
      }
      setExportErrors(nextErrors);
      setPdfState({
        status: "error",
        message: "Complete your full name and valid contact email before downloading a PDF.",
      });
      setMobileTab("edit");

      const firstInvalidId = nextErrors.fullName ? "personal-fullName" : "personal-email";
      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidId)?.focus();
      });
      return;
    }

    setExportErrors({});
    setPdfState({ status: "preparing" });

    try {
      const { downloadClassicPdf } = await import("../features/resumes/exportClassicPdf");
      await downloadClassicPdf(latestValues.title, contentSnapshot);
      setPdfState({ status: "idle" });
    } catch {
      setPdfState({
        status: "error",
        message: "Could not generate the PDF file. Your draft is safe—please try again.",
      });
    }
  };

  if (loadState.status === "loading") {
    return (
      <main className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-12">
        <p role="status" className="text-sm font-medium text-muted-ink">
          Loading resume…
        </p>
      </main>
    );
  }

  if (loadState.status === "unavailable") {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-aubergine">This resume is unavailable</h1>
        <p className="mt-2 text-sm text-muted-ink">
          It may have been deleted or belongs to another account.
        </p>
        <Link
          to="/resumes"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-coral px-5 py-2.5 text-sm font-semibold text-aubergine hover:bg-coral-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>My resumes</span>
        </Link>
      </main>
    );
  }

  if (loadState.status === "error") {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
        <StatusBanner
          tone="error"
          title="Could not open resume"
          message={loadState.message}
          action={
            <button
              type="button"
              onClick={() => resumeId && void loadExistingResume(resumeId)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          }
        />
        <div className="mt-4">
          <Link to="/resumes" className="text-sm font-semibold text-aubergine underline">
            Back to My resumes
          </Link>
        </div>
      </main>
    );
  }

  const saveStatusText =
    saveState.status === "saving"
      ? "Saving…"
      : saveState.status === "error"
        ? "Save failed"
        : hasUnsavedChanges
          ? "Unsaved changes"
          : isPersisted
            ? "Saved"
            : "New draft";

  return (
    <div className="min-h-screen bg-warm-white text-aubergine">
      <header className="border-b border-divider bg-paper">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/resumes"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-3 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>My resumes</span>
            </Link>
            <div>
              <h1 className="text-lg font-bold text-aubergine sm:text-xl">
                {liveTitle.trim() || "Untitled resume"}
              </h1>
              <p
                role="status"
                aria-live="polite"
                className={`text-xs font-medium ${
                  saveState.status === "error"
                    ? "text-error"
                    : !hasUnsavedChanges && isPersisted
                      ? "text-success"
                      : "text-muted-ink"
                }`}
              >
                {saveStatusText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saveState.status === "saving"}
              onClick={() => void handleSave()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-aubergine hover:bg-coral-hover disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saveState.status === "saving" ? "Saving…" : "Save draft"}</span>
            </button>
            <button
              type="button"
              disabled={pdfState.status === "preparing"}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-4 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{pdfState.status === "preparing" ? "Preparing PDF…" : "Download PDF"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
        {saveState.status === "error" ? (
          <div className="mb-5">
            <StatusBanner
              tone="error"
              title="Could not save draft"
              message={saveState.message}
              action={
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="min-h-[44px] rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
                >
                  Retry save
                </button>
              }
            />
          </div>
        ) : null}

        {pdfState.status === "preparing" ? (
          <div className="mb-5">
            <StatusBanner tone="info" message="Preparing PDF…" />
          </div>
        ) : null}

        {pdfState.status === "error" ? (
          <div className="mb-5">
            <StatusBanner
              tone="error"
              title="PDF download blocked"
              message={pdfState.message}
              action={
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  className="min-h-[44px] rounded-lg border border-control-border bg-paper px-3.5 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
                >
                  Retry PDF
                </button>
              }
            />
          </div>
        ) : null}

        <div
          role="tablist"
          aria-label="Editor view"
          className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-divider bg-paper p-1.5 lg:hidden"
        >
          <button
            type="button"
            role="tab"
            id="tab-edit"
            aria-selected={mobileTab === "edit"}
            aria-controls="panel-edit"
            onClick={() => setMobileTab("edit")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
              mobileTab === "edit"
                ? "bg-coral text-aubergine"
                : "text-muted-ink hover:text-aubergine"
            }`}
          >
            <PencilLine className="h-4 w-4" aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-preview"
            aria-selected={mobileTab === "preview"}
            aria-controls="panel-preview"
            onClick={() => setMobileTab("preview")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
              mobileTab === "preview"
                ? "bg-coral text-aubergine"
                : "text-muted-ink hover:text-aubergine"
            }`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div
            id="panel-edit"
            role="tabpanel"
            aria-labelledby="tab-edit"
            className={`space-y-4 lg:col-span-6 ${mobileTab === "edit" ? "block" : "hidden lg:block"}`}
          >
            <section className="rounded-xl border border-divider bg-paper p-4 sm:p-5">
              <label htmlFor="resume-title" className="block text-sm font-medium text-aubergine">
                Resume title (dashboard label)
              </label>
              <input
                id="resume-title"
                type="text"
                aria-invalid={Boolean(titleError)}
                aria-describedby={titleError ? "resume-title-error" : undefined}
                placeholder="e.g. Frontend Internship"
                {...register("title", {
                  onChange: () => {
                    if (titleError) setTitleError(null);
                  },
                })}
                className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-paper px-3 py-2 text-base text-aubergine ${
                  titleError ? "border-error" : "border-control-border"
                }`}
              />
              {titleError ? (
                <p id="resume-title-error" role="alert" className="mt-1.5 text-sm text-error">
                  {titleError}
                </p>
              ) : null}
            </section>

            <EditorSections
              register={register}
              control={control}
              errors={errors}
              exportErrors={exportErrors}
              onClearExportError={(field) => {
                setExportErrors((prev) => ({ ...prev, [field]: undefined }));
              }}
            />
          </div>

          <section
            id="panel-preview"
            role="tabpanel"
            aria-labelledby="tab-preview"
            aria-label="Live resume preview"
            className={`rounded-xl border border-divider bg-paper p-4 sm:p-5 lg:sticky lg:top-6 lg:col-span-6 ${
              mobileTab === "preview" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-3">
              <h2 className="text-base font-semibold text-aubergine">Live preview</h2>
              <div className="flex items-center gap-2">
                <label htmlFor="template-picker" className="text-xs font-medium text-muted-ink">
                  Template
                </label>
                <select
                  id="template-picker"
                  {...register("template")}
                  className="min-h-[36px] rounded-lg border border-control-border bg-paper px-2.5 py-1 text-xs font-semibold text-aubergine"
                >
                  <option value="classic">Classic (Single column)</option>
                </select>
              </div>
            </div>
            <ClassicResumePreview content={liveContent} />
          </section>
        </div>
      </main>

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title="Leave without saving?"
        description="You have unsaved changes in this resume. If you leave now, your recent edits will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}
