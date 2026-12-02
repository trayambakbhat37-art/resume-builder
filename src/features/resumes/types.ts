export type ResumeTemplate = "classic";

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  portfolioUrl: string;
}

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  graduationYear: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  description: string;
  url: string;
}

export interface ResumeContent {
  personalInfo: PersonalInfo;
  summary: string;
  education: EducationEntry[];
  skills: string[];
  projects: ProjectEntry[];
}

export interface ResumeRecord {
  id: string;
  owner_id: string;
  title: string;
  template: ResumeTemplate;
  content: ResumeContent;
  created_at: string;
  updated_at: string;
}

export interface ResumeSummaryItem {
  id: string;
  title: string;
  template: ResumeTemplate;
  updated_at: string;
}
