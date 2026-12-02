-- ResumeCraft Phase 0 database migration
-- Single custom table: public.resumes with strict owner-scoped RLS and column grants.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled resume',
  template text NOT NULL DEFAULT 'classic',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT resumes_title_nonblank CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT resumes_template_supported CHECK (template IN ('classic', 'modern')),
  CONSTRAINT resumes_content_is_object CHECK (jsonb_typeof(content) = 'object')
);

CREATE INDEX IF NOT EXISTS resumes_owner_updated_idx
  ON public.resumes (owner_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.set_resumes_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_resumes_updated_at ON public.resumes;
CREATE TRIGGER trg_resumes_updated_at
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_resumes_updated_at();

ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

-- Restrict table privileges to authenticated users and only client-writable columns.
-- Ownership (owner_id) and timestamps (created_at, updated_at) remain database-controlled.
REVOKE ALL ON TABLE public.resumes FROM PUBLIC;
REVOKE ALL ON TABLE public.resumes FROM anon;
REVOKE ALL ON TABLE public.resumes FROM authenticated;

GRANT SELECT, DELETE ON TABLE public.resumes TO authenticated;
GRANT INSERT (id, title, template, content) ON TABLE public.resumes TO authenticated;
GRANT UPDATE (title, template, content) ON TABLE public.resumes TO authenticated;

DROP POLICY IF EXISTS resumes_select_own ON public.resumes;
CREATE POLICY resumes_select_own
  ON public.resumes
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = owner_id);

DROP POLICY IF EXISTS resumes_insert_own ON public.resumes;
CREATE POLICY resumes_insert_own
  ON public.resumes
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_id);

DROP POLICY IF EXISTS resumes_update_own ON public.resumes;
CREATE POLICY resumes_update_own
  ON public.resumes
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = owner_id)
  WITH CHECK ((SELECT auth.uid()) = owner_id);

DROP POLICY IF EXISTS resumes_delete_own ON public.resumes;
CREATE POLICY resumes_delete_own
  ON public.resumes
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = owner_id);
