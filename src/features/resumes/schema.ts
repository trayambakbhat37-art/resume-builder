import { z } from "zod";
import type { ResumeContent } from "./types";

const trimmedString = z.string().transform((value) => value.trim());

/** Allows only http/https URLs when rendering clickable resume links. */
export function isSafeHttpUrl(rawUrl: string): boolean {
  const value = rawUrl.trim();
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const personalInfoDraftSchema = z.object({
  fullName: trimmedString.default(""),
  email: trimmedString.default(""),
  phone: trimmedString.default(""),
  location: trimmedString.default(""),
  portfolioUrl: trimmedString.default(""),
});

export const educationEntrySchema = z.object({
  id: z.string().min(1),
  institution: trimmedString.default(""),
  degree: trimmedString.default(""),
  graduationYear: trimmedString.default(""),
});

export const projectEntrySchema = z.object({
  id: z.string().min(1),
  name: trimmedString.default(""),
  description: trimmedString.default(""),
  url: trimmedString.default(""),
});

export const resumeContentDraftSchema = z.object({
  personalInfo: personalInfoDraftSchema.default({
    fullName: "",
    email: "",
    phone: "",
    location: "",
    portfolioUrl: "",
  }),
  summary: trimmedString.default(""),
  education: z.array(educationEntrySchema).default([]),
  skills: z.array(trimmedString).default([]),
  projects: z.array(projectEntrySchema).default([]),
});

export const resumeTemplateSchema = z.literal("classic").catch("classic");

export const resumeTitleSchema = z
  .string()
  .transform((value) => value.trim())
  .pipe(z.string().min(1, "Enter a resume title."));

export const exportRequirementsSchema = z.object({
  personalInfo: z.object({
    fullName: z.string().trim().min(1, "Full name is required before downloading a PDF."),
    email: z
      .string()
      .trim()
      .min(1, "Contact email is required before downloading a PDF.")
      .email("Enter a valid contact email address."),
  }),
});

export function createEmptyResumeContent(): ResumeContent {
  return {
    personalInfo: {
      fullName: "",
      email: "",
      phone: "",
      location: "",
      portfolioUrl: "",
    },
    summary: "",
    education: [],
    skills: [],
    projects: [],
  };
}

export function normalizeResumeContent(raw: unknown): ResumeContent {
  const parsed = resumeContentDraftSchema.safeParse(raw ?? {});
  if (!parsed.success) {
    return createEmptyResumeContent();
  }
  return {
    ...parsed.data,
    skills: parsed.data.skills.filter((skill) => skill.length > 0),
  };
}

export function parseSkillsInput(rawSkills: string): string[] {
  return rawSkills
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
