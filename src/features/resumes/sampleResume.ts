import type { ResumeContent } from "./types";

/**
 * Fictional student resume shown on the public landing page.
 * Contains no real student data or credentials.
 */
export const SAMPLE_RESUME_TITLE = "Frontend Internship";

export const SAMPLE_RESUME_CONTENT: ResumeContent = {
  personalInfo: {
    fullName: "Aarav Kulkarni",
    email: "aarav.kulkarni@example.edu",
    phone: "+91 98765 01024",
    location: "Pune, India",
    portfolioUrl: "https://example.edu/aarav-portfolio",
  },
  summary:
    "First-year Computer Science undergraduate building accessible web interfaces with React, TypeScript, and clean data models. Seeking a summer frontend engineering internship.",
  education: [
    {
      id: "sample-edu-1",
      institution: "Sahyadri Institute of Technology",
      degree: "B.Tech in Computer Science and Engineering",
      graduationYear: "Expected 2029",
    },
  ],
  skills: [
    "HTML & CSS",
    "TypeScript",
    "React",
    "Tailwind CSS",
    "Git & GitHub",
    "SQL Basics",
  ],
  projects: [
    {
      id: "sample-proj-1",
      name: "Campus Bus Tracker",
      description:
        "Built a mobile-friendly timetable web app showing live route stops and search filtering for 400+ daily commuters.",
      url: "https://example.edu/projects/bus-tracker",
    },
    {
      id: "sample-proj-2",
      name: "Lab Notes Markdown Organizer",
      description:
        "Created a keyboard-accessible study planner with tag filtering, responsive layout, and print-ready study sheets.",
      url: "https://example.edu/projects/lab-notes",
    },
  ],
};
