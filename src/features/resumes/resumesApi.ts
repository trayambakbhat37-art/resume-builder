import { supabase } from "../../lib/supabase";
import { normalizeResumeContent, resumeTemplateSchema } from "./schema";
import type { ResumeContent, ResumeRecord, ResumeSummaryItem, ResumeTemplate } from "./types";

export type ApiOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "unavailable" | "validation" | "retryable"; message: string };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function mapSupabaseError(
  error: { code?: string; message?: string; status?: number } | null,
  fallback: string,
): { kind: "unavailable" | "validation" | "retryable"; message: string } {
  if (!error) {
    return { kind: "retryable", message: fallback };
  }

  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "PGRST116") {
    return { kind: "unavailable", message: "This resume is unavailable." };
  }
  if (code === "23514" || code === "22P02") {
    return {
      kind: "validation",
      message: "Resume title or content did not pass validation.",
    };
  }
  if (code === "42501" || message.includes("row-level security") || message.includes("permission denied")) {
    return { kind: "unavailable", message: "This resume is unavailable." };
  }
  if (code === "PGRST205" || message.includes("could not find the table")) {
    return {
      kind: "retryable",
      message:
        "The resumes database table is not ready yet. Run the Supabase migration and try again.",
    };
  }
  if (message.includes("failed to fetch") || message.includes("network")) {
    return {
      kind: "retryable",
      message: "Network error while contacting the database. Please try again.",
    };
  }
  return { kind: "retryable", message: error.message || fallback };
}

function parseResumeRecord(row: {
  id: string;
  owner_id: string;
  title: string;
  template: string;
  content: unknown;
  created_at: string;
  updated_at: string;
}): ResumeRecord {
  return {
    id: row.id,
    owner_id: row.owner_id,
    title: row.title,
    template: resumeTemplateSchema.parse(row.template),
    content: normalizeResumeContent(row.content),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listResumes(): Promise<ApiOutcome<ResumeSummaryItem[]>> {
  if (!supabase) {
    return { ok: false, kind: "retryable", message: "Supabase client is not configured." };
  }

  try {
    const { data, error } = await supabase
      .from("resumes")
      .select("id, title, template, updated_at")
      .order("updated_at", { ascending: false });

    if (error) {
      return { ok: false, ...mapSupabaseError(error, "Could not load your resumes.") };
    }

    const items: ResumeSummaryItem[] = (data ?? []).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      template: resumeTemplateSchema.parse(row.template),
      updated_at: String(row.updated_at),
    }));

    return { ok: true, data: items };
  } catch (error) {
    return {
      ok: false,
      ...mapSupabaseError(error as { message?: string }, "Could not load your resumes."),
    };
  }
}

export async function getResumeById(id: string): Promise<ApiOutcome<ResumeRecord>> {
  if (!supabase) {
    return { ok: false, kind: "retryable", message: "Supabase client is not configured." };
  }

  if (!isValidUuid(id)) {
    return { ok: false, kind: "unavailable", message: "This resume is unavailable." };
  }

  try {
    const { data, error } = await supabase
      .from("resumes")
      .select("id, owner_id, title, template, content, created_at, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return { ok: false, ...mapSupabaseError(error, "Could not open this resume.") };
    }

    if (!data) {
      return { ok: false, kind: "unavailable", message: "This resume is unavailable." };
    }

    return { ok: true, data: parseResumeRecord(data) };
  } catch (error) {
    return {
      ok: false,
      ...mapSupabaseError(error as { message?: string }, "Could not open this resume."),
    };
  }
}

export interface SaveResumePayload {
  id: string;
  title: string;
  template: ResumeTemplate;
  content: ResumeContent;
}

export async function updateResume(payload: SaveResumePayload): Promise<ApiOutcome<ResumeRecord>> {
  if (!supabase) {
    return { ok: false, kind: "retryable", message: "Supabase client is not configured." };
  }

  const trimmedTitle = payload.title.trim();
  if (!trimmedTitle) {
    return { ok: false, kind: "validation", message: "Enter a nonblank resume title before saving." };
  }

  try {
    const { data, error } = await supabase
      .from("resumes")
      .update({
        title: trimmedTitle,
        template: payload.template,
        content: payload.content,
      })
      .eq("id", payload.id)
      .select("id, owner_id, title, template, content, created_at, updated_at")
      .maybeSingle();

    if (error) {
      return { ok: false, ...mapSupabaseError(error, "Could not save your draft.") };
    }

    if (!data) {
      return { ok: false, kind: "unavailable", message: "This resume is unavailable." };
    }

    return { ok: true, data: parseResumeRecord(data) };
  } catch (error) {
    return {
      ok: false,
      ...mapSupabaseError(error as { message?: string }, "Could not save your draft."),
    };
  }
}

export async function createResume(payload: SaveResumePayload): Promise<ApiOutcome<ResumeRecord>> {
  if (!supabase) {
    return { ok: false, kind: "retryable", message: "Supabase client is not configured." };
  }

  const trimmedTitle = payload.title.trim();
  if (!trimmedTitle) {
    return { ok: false, kind: "validation", message: "Enter a nonblank resume title before saving." };
  }

  try {
    const { data, error } = await supabase
      .from("resumes")
      .insert({
        id: payload.id,
        title: trimmedTitle,
        template: payload.template,
        content: payload.content,
      })
      .select("id, owner_id, title, template, content, created_at, updated_at")
      .single();

    if (error) {
      // Recovery for duplicate ID after a lost insert response: check if owned row exists, then update.
      if (error.code === "23505") {
        const existing = await supabase
          .from("resumes")
          .select("id")
          .eq("id", payload.id)
          .maybeSingle();
        if (!existing.error && existing.data) {
          return updateResume(payload);
        }
      }
      return { ok: false, ...mapSupabaseError(error, "Could not save your new resume.") };
    }

    if (!data) {
      return { ok: false, kind: "retryable", message: "Save did not return a saved resume." };
    }

    return { ok: true, data: parseResumeRecord(data) };
  } catch (error) {
    return {
      ok: false,
      ...mapSupabaseError(error as { message?: string }, "Could not save your new resume."),
    };
  }
}

export async function deleteResumeById(id: string): Promise<ApiOutcome<{ id: string }>> {
  if (!supabase) {
    return { ok: false, kind: "retryable", message: "Supabase client is not configured." };
  }

  if (!isValidUuid(id)) {
    return { ok: false, kind: "unavailable", message: "This resume is unavailable." };
  }

  try {
    const { data, error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return { ok: false, ...mapSupabaseError(error, "Could not delete this resume.") };
    }

    if (!data) {
      return { ok: false, kind: "unavailable", message: "This resume is unavailable." };
    }

    return { ok: true, data: { id: String(data.id) } };
  } catch (error) {
    return {
      ok: false,
      ...mapSupabaseError(error as { message?: string }, "Could not delete this resume."),
    };
  }
}
