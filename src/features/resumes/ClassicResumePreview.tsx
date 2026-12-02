import { isSafeHttpUrl } from "./schema";
import type { ResumeContent } from "./types";

interface ClassicResumePreviewProps {
  content: ResumeContent;
  compact?: boolean;
}

function hasText(value: string): boolean {
  return value.trim().length > 0;
}

export function ClassicResumePreview({ content, compact = false }: ClassicResumePreviewProps) {
  const { personalInfo, summary, education, skills, projects } = content;

  const visibleEducation = education.filter(
    (entry) => hasText(entry.institution) || hasText(entry.degree) || hasText(entry.graduationYear),
  );
  const visibleProjects = projects.filter(
    (entry) => hasText(entry.name) || hasText(entry.description) || hasText(entry.url),
  );
  const visibleSkills = skills.map((skill) => skill.trim()).filter(Boolean);

  const contactItems = [
    personalInfo.email.trim(),
    personalInfo.phone.trim(),
    personalInfo.location.trim(),
  ].filter(Boolean);

  const portfolioUrl = personalInfo.portfolioUrl.trim();
  const hasPortfolio = hasText(portfolioUrl);
  const portfolioIsLink = isSafeHttpUrl(portfolioUrl);

  const hasAnyContent =
    hasText(personalInfo.fullName) ||
    contactItems.length > 0 ||
    hasPortfolio ||
    hasText(summary) ||
    visibleEducation.length > 0 ||
    visibleSkills.length > 0 ||
    visibleProjects.length > 0;

  return (
    <article
      aria-label="Classic resume preview"
      className={`w-full rounded-lg border border-divider bg-paper text-aubergine ${
        compact ? "p-5 sm:p-6 text-[13px]" : "p-6 sm:p-8 text-sm"
      }`}
    >
      {!hasAnyContent ? (
        <p className="py-12 text-center text-sm text-muted-ink">
          Start filling in your personal details, summary, education, skills, or projects to preview your resume here.
        </p>
      ) : (
        <div className="space-y-4 leading-relaxed">
          <header className="border-b border-divider pb-3">
            <h3 className={`font-bold tracking-tight text-aubergine ${compact ? "text-xl" : "text-2xl"}`}>
              {hasText(personalInfo.fullName) ? personalInfo.fullName.trim() : "Your Name"}
            </h3>
            {(contactItems.length > 0 || hasPortfolio) && (
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-ink">
                {contactItems.map((item, index) => (
                  <span key={`${item}-${index}`} className="inline-flex items-center gap-2">
                    {index > 0 ? <span aria-hidden="true">·</span> : null}
                    <span className="break-all">{item}</span>
                  </span>
                ))}
                {hasPortfolio ? (
                  <span className="inline-flex items-center gap-2">
                    {contactItems.length > 0 ? <span aria-hidden="true">·</span> : null}
                    {portfolioIsLink ? (
                      <a
                        href={portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all underline decoration-control-border underline-offset-2 hover:text-aubergine"
                      >
                        {portfolioUrl}
                      </a>
                    ) : (
                      <span className="break-all">{portfolioUrl}</span>
                    )}
                  </span>
                ) : null}
              </p>
            )}
          </header>

          {hasText(summary) ? (
            <section aria-label="Professional summary">
              <h4 className="border-b border-divider pb-1 text-xs font-bold uppercase tracking-wider text-aubergine">
                Professional Summary
              </h4>
              <p className="mt-2 whitespace-pre-line text-aubergine/90">{summary.trim()}</p>
            </section>
          ) : null}

          {visibleEducation.length > 0 ? (
            <section aria-label="Education">
              <h4 className="border-b border-divider pb-1 text-xs font-bold uppercase tracking-wider text-aubergine">
                Education
              </h4>
              <ul className="mt-2 space-y-2">
                {visibleEducation.map((entry) => (
                  <li key={entry.id} className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-baseline">
                    <div>
                      {hasText(entry.institution) ? (
                        <p className="font-semibold text-aubergine">{entry.institution.trim()}</p>
                      ) : null}
                      {hasText(entry.degree) ? (
                        <p className="text-muted-ink">{entry.degree.trim()}</p>
                      ) : null}
                    </div>
                    {hasText(entry.graduationYear) ? (
                      <span className="shrink-0 text-xs font-medium text-muted-ink">
                        {entry.graduationYear.trim()}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {visibleSkills.length > 0 ? (
            <section aria-label="Skills">
              <h4 className="border-b border-divider pb-1 text-xs font-bold uppercase tracking-wider text-aubergine">
                Skills
              </h4>
              <p className="mt-2 text-aubergine/90">{visibleSkills.join(" · ")}</p>
            </section>
          ) : null}

          {visibleProjects.length > 0 ? (
            <section aria-label="Projects">
              <h4 className="border-b border-divider pb-1 text-xs font-bold uppercase tracking-wider text-aubergine">
                Projects
              </h4>
              <ul className="mt-2 space-y-2.5">
                {visibleProjects.map((project) => {
                  const projectUrl = project.url.trim();
                  const safeUrl = isSafeHttpUrl(projectUrl);
                  return (
                    <li key={project.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        {hasText(project.name) ? (
                          <p className="font-semibold text-aubergine">{project.name.trim()}</p>
                        ) : null}
                        {hasText(projectUrl) ? (
                          safeUrl ? (
                            <a
                              href={projectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-all text-xs text-muted-ink underline decoration-control-border underline-offset-2 hover:text-aubergine"
                            >
                              {projectUrl}
                            </a>
                          ) : (
                            <span className="break-all text-xs text-muted-ink">{projectUrl}</span>
                          )
                        ) : null}
                      </div>
                      {hasText(project.description) ? (
                        <p className="mt-0.5 whitespace-pre-line text-aubergine/90">
                          {project.description.trim()}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </article>
  );
}
