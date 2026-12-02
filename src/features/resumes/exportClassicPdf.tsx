import { Document, Link, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { isSafeHttpUrl } from "./schema";
import type { ResumeContent } from "./types";

function hasText(value: string): boolean {
  return value.trim().length > 0;
}

export function toSafePdfFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${cleaned || "resume"}.pdf`;
}

const styles = StyleSheet.create({
  page: {
    size: "A4",
    backgroundColor: "#FFFFFF",
    color: "#21152A",
    fontFamily: "Helvetica",
    fontSize: 10.5,
    lineHeight: 1.45,
    paddingTop: 36,
    paddingBottom: 36,
    paddingHorizontal: 40,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: "#D8CFD9",
    paddingBottom: 10,
    marginBottom: 14,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    lineHeight: 1.2,
    color: "#21152A",
    marginBottom: 4,
  },
  contactRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    fontSize: 9.5,
    color: "#62566A",
  },
  contactLink: {
    color: "#62566A",
    textDecoration: "underline",
  },
  section: {
    marginBottom: 13,
  },
  sectionHeading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: "#21152A",
    borderBottomWidth: 1,
    borderBottomColor: "#D8CFD9",
    paddingBottom: 3,
    marginBottom: 6,
  },
  paragraph: {
    fontSize: 10.5,
    color: "#21152A",
  },
  entryBlock: {
    marginBottom: 7,
  },
  entryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  entryTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
    color: "#21152A",
  },
  entryMeta: {
    fontSize: 9.5,
    color: "#62566A",
  },
  entryLink: {
    fontSize: 9,
    color: "#62566A",
    textDecoration: "underline",
  },
});

export function ClassicResumePdfDocument({ content }: { content: ResumeContent }) {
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

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.name}>
            {hasText(personalInfo.fullName) ? personalInfo.fullName.trim() : "Your Name"}
          </Text>
          {(contactItems.length > 0 || hasPortfolio) && (
            <View style={styles.contactRow}>
              {contactItems.map((item, index) => (
                <Text key={`${item}-${index}`}>
                  {index > 0 ? "  ·  " : ""}
                  {item}
                </Text>
              ))}
              {hasPortfolio ? (
                <>
                  {contactItems.length > 0 ? <Text>{"  ·  "}</Text> : null}
                  {portfolioIsLink ? (
                    <Link src={portfolioUrl} style={styles.contactLink}>
                      {portfolioUrl}
                    </Link>
                  ) : (
                    <Text>{portfolioUrl}</Text>
                  )}
                </>
              ) : null}
            </View>
          )}
        </View>

        {hasText(summary) ? (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Professional Summary</Text>
            <Text style={styles.paragraph}>{summary.trim()}</Text>
          </View>
        ) : null}

        {visibleEducation.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Education</Text>
            {visibleEducation.map((entry) => (
              <View key={entry.id} style={styles.entryBlock} wrap={false}>
                <View style={styles.entryHeader}>
                  {hasText(entry.institution) ? (
                    <Text style={styles.entryTitle}>{entry.institution.trim()}</Text>
                  ) : (
                    <Text style={styles.entryTitle}> </Text>
                  )}
                  {hasText(entry.graduationYear) ? (
                    <Text style={styles.entryMeta}>{entry.graduationYear.trim()}</Text>
                  ) : null}
                </View>
                {hasText(entry.degree) ? (
                  <Text style={styles.entryMeta}>{entry.degree.trim()}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {visibleSkills.length > 0 ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionHeading}>Skills</Text>
            <Text style={styles.paragraph}>{visibleSkills.join("  ·  ")}</Text>
          </View>
        ) : null}

        {visibleProjects.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Projects</Text>
            {visibleProjects.map((project) => {
              const projectUrl = project.url.trim();
              const safeUrl = isSafeHttpUrl(projectUrl);
              return (
                <View key={project.id} style={styles.entryBlock} wrap={false}>
                  <View style={styles.entryHeader}>
                    {hasText(project.name) ? (
                      <Text style={styles.entryTitle}>{project.name.trim()}</Text>
                    ) : (
                      <Text style={styles.entryTitle}> </Text>
                    )}
                    {hasText(projectUrl) ? (
                      safeUrl ? (
                        <Link src={projectUrl} style={styles.entryLink}>
                          {projectUrl}
                        </Link>
                      ) : (
                        <Text style={styles.entryMeta}>{projectUrl}</Text>
                      )
                    ) : null}
                  </View>
                  {hasText(project.description) ? (
                    <Text style={styles.paragraph}>{project.description.trim()}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

export async function generateClassicPdfBlob(content: ResumeContent): Promise<Blob> {
  return pdf(<ClassicResumePdfDocument content={content} />).toBlob();
}

export async function downloadClassicPdf(title: string, content: ResumeContent): Promise<void> {
  const blob = await generateClassicPdfBlob(content);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = toSafePdfFilename(title);
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}
