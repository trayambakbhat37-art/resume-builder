import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { EducationEntry, PersonalInfo, ProjectEntry } from "./types";

export interface EditorFormValues {
  title: string;
  template: "classic";
  personalInfo: PersonalInfo;
  summary: string;
  education: EducationEntry[];
  skillsText: string;
  projects: ProjectEntry[];
}

interface CollapsibleSectionProps {
  id: string;
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

function CollapsibleSection({
  id,
  title,
  description,
  defaultOpen = true,
  children,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = `${id}-content`;

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-xl border border-divider bg-paper">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-warm-white/60 sm:px-5"
      >
        <div>
          <h2 id={`${id}-heading`} className="text-base font-semibold text-aubergine">
            {title}
          </h2>
          {description ? <p className="text-xs text-muted-ink">{description}</p> : null}
        </div>
        {open ? (
          <ChevronDown className="h-5 w-5 shrink-0 text-muted-ink" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-ink" aria-hidden="true" />
        )}
      </button>

      {open ? <div id={contentId} className="border-t border-divider px-4 py-4 sm:px-5">{children}</div> : null}
    </section>
  );
}

interface EditorSectionsProps {
  register: UseFormRegister<EditorFormValues>;
  control: Control<EditorFormValues>;
  errors: FieldErrors<EditorFormValues>;
  exportErrors: { fullName?: string; email?: string };
  onClearExportError: (field: "fullName" | "email") => void;
}

export function EditorSections({
  register,
  control,
  errors,
  exportErrors,
  onClearExportError,
}: EditorSectionsProps) {
  const {
    fields: educationFields,
    append: appendEducation,
    remove: removeEducation,
  } = useFieldArray({
    control,
    name: "education",
    keyName: "fieldKey",
  });

  const {
    fields: projectFields,
    append: appendProject,
    remove: removeProject,
  } = useFieldArray({
    control,
    name: "projects",
    keyName: "fieldKey",
  });

  const fullNameError = exportErrors.fullName ?? errors.personalInfo?.fullName?.message;
  const emailError = exportErrors.email ?? errors.personalInfo?.email?.message;

  return (
    <div className="space-y-4">
      <CollapsibleSection
        id="section-personal"
        title="Personal information"
        description="Name and contact email are required before downloading a PDF."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="personal-fullName" className="block text-sm font-medium text-aubergine">
              Full name
            </label>
            <input
              id="personal-fullName"
              type="text"
              placeholder="e.g. Aarav Kulkarni"
              aria-invalid={Boolean(fullNameError)}
              aria-describedby={fullNameError ? "personal-fullName-error" : undefined}
              {...register("personalInfo.fullName", {
                onChange: () => onClearExportError("fullName"),
              })}
              className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-paper px-3 py-2 text-base text-aubergine ${
                fullNameError ? "border-error" : "border-control-border"
              }`}
            />
            {fullNameError ? (
              <p id="personal-fullName-error" role="alert" className="mt-1.5 text-sm text-error">
                {fullNameError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="personal-email" className="block text-sm font-medium text-aubergine">
              Contact email
            </label>
            <input
              id="personal-email"
              type="email"
              placeholder="e.g. aarav@example.edu"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "personal-email-error" : undefined}
              {...register("personalInfo.email", {
                onChange: () => onClearExportError("email"),
              })}
              className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-paper px-3 py-2 text-base text-aubergine ${
                emailError ? "border-error" : "border-control-border"
              }`}
            />
            {emailError ? (
              <p id="personal-email-error" role="alert" className="mt-1.5 text-sm text-error">
                {emailError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="personal-phone" className="block text-sm font-medium text-aubergine">
              Phone (optional)
            </label>
            <input
              id="personal-phone"
              type="tel"
              placeholder="e.g. +91 98765 01024"
              {...register("personalInfo.phone")}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
            />
          </div>

          <div>
            <label htmlFor="personal-location" className="block text-sm font-medium text-aubergine">
              Location (optional)
            </label>
            <input
              id="personal-location"
              type="text"
              placeholder="e.g. Pune, India"
              {...register("personalInfo.location")}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
            />
          </div>

          <div>
            <label htmlFor="personal-portfolioUrl" className="block text-sm font-medium text-aubergine">
              Portfolio or LinkedIn URL (optional)
            </label>
            <input
              id="personal-portfolioUrl"
              type="url"
              placeholder="https://example.edu/portfolio"
              {...register("personalInfo.portfolioUrl")}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
            />
          </div>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="section-summary"
        title="Professional summary"
        description="A brief paragraph about your focus, coursework, or internship goal."
      >
        <div>
          <label htmlFor="summary-text" className="block text-sm font-medium text-aubergine">
            Summary
          </label>
          <textarea
            id="summary-text"
            rows={4}
            placeholder="First-year Computer Science student building accessible React and TypeScript projects..."
            {...register("summary")}
            className="mt-1.5 block w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="section-education"
        title="Education"
        description="Add one or more colleges, degrees, or expected graduation years."
      >
        <div className="space-y-4">
          {educationFields.length === 0 ? (
            <p className="text-sm text-muted-ink">
              No education entries added yet. Leave empty to omit this section from your resume.
            </p>
          ) : (
            educationFields.map((field, index) => (
              <div
                key={field.fieldKey}
                className="space-y-3 rounded-lg border border-divider bg-warm-white/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-aubergine">Education {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() => removeEducation(index)}
                    aria-label={`Remove education entry ${index + 1}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-error/40 bg-paper px-3 py-1.5 text-xs font-semibold text-error hover:bg-error-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <input type="hidden" {...register(`education.${index}.id`)} />

                <div>
                  <label
                    htmlFor={`edu-institution-${index}`}
                    className="block text-sm font-medium text-aubergine"
                  >
                    Institution
                  </label>
                  <input
                    id={`edu-institution-${index}`}
                    type="text"
                    placeholder="e.g. Sahyadri Institute of Technology"
                    {...register(`education.${index}.institution`)}
                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`edu-degree-${index}`}
                      className="block text-sm font-medium text-aubergine"
                    >
                      Degree or course
                    </label>
                    <input
                      id={`edu-degree-${index}`}
                      type="text"
                      placeholder="e.g. B.Tech in Computer Science"
                      {...register(`education.${index}.degree`)}
                      className="mt-1 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`edu-year-${index}`}
                      className="block text-sm font-medium text-aubergine"
                    >
                      Graduation or expected year
                    </label>
                    <input
                      id={`edu-year-${index}`}
                      type="text"
                      placeholder="e.g. Expected 2029"
                      {...register(`education.${index}.graduationYear`)}
                      className="mt-1 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                    />
                  </div>
                </div>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={() =>
              appendEducation({
                id: crypto.randomUUID(),
                institution: "",
                degree: "",
                graduationYear: "",
              })
            }
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-4 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add education</span>
          </button>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="section-skills"
        title="Skills"
        description="Separate skills with commas."
      >
        <div>
          <label htmlFor="skills-input" className="block text-sm font-medium text-aubergine">
            Skill names
          </label>
          <input
            id="skills-input"
            type="text"
            placeholder="e.g. HTML & CSS, TypeScript, React, Git, SQL"
            aria-describedby="skills-hint"
            {...register("skillsText")}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
          />
          <p id="skills-hint" className="mt-1.5 text-xs text-muted-ink">
            Comma-separated values appear cleanly in the preview and PDF.
          </p>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="section-projects"
        title="Projects"
        description="Highlight coursework, hackathon, or personal projects."
      >
        <div className="space-y-4">
          {projectFields.length === 0 ? (
            <p className="text-sm text-muted-ink">
              No projects added yet. Leave empty to omit this section from your resume.
            </p>
          ) : (
            projectFields.map((field, index) => (
              <div
                key={field.fieldKey}
                className="space-y-3 rounded-lg border border-divider bg-warm-white/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-aubergine">Project {index + 1}</h3>
                  <button
                    type="button"
                    onClick={() => removeProject(index)}
                    aria-label={`Remove project entry ${index + 1}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-error/40 bg-paper px-3 py-1.5 text-xs font-semibold text-error hover:bg-error-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <input type="hidden" {...register(`projects.${index}.id`)} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`proj-name-${index}`}
                      className="block text-sm font-medium text-aubergine"
                    >
                      Project name
                    </label>
                    <input
                      id={`proj-name-${index}`}
                      type="text"
                      placeholder="e.g. Campus Bus Tracker"
                      {...register(`projects.${index}.name`)}
                      className="mt-1 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`proj-url-${index}`}
                      className="block text-sm font-medium text-aubergine"
                    >
                      Project URL (optional)
                    </label>
                    <input
                      id={`proj-url-${index}`}
                      type="url"
                      placeholder="https://github.com/..."
                      {...register(`projects.${index}.url`)}
                      className="mt-1 block min-h-[44px] w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`proj-description-${index}`}
                    className="block text-sm font-medium text-aubergine"
                  >
                    Short description
                  </label>
                  <textarea
                    id={`proj-description-${index}`}
                    rows={3}
                    placeholder="What you built, tools used, and who it helped..."
                    {...register(`projects.${index}.description`)}
                    className="mt-1 block w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-base text-aubergine"
                  />
                </div>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={() =>
              appendProject({
                id: crypto.randomUUID(),
                name: "",
                description: "",
                url: "",
              })
            }
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-control-border bg-paper px-4 py-2 text-sm font-semibold text-aubergine hover:bg-warm-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add project</span>
          </button>
        </div>
      </CollapsibleSection>
    </div>
  );
}
