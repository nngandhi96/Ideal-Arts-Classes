-- ====================================================================
-- Ideal Arts Classes - Admin Panel Live Sync & PDF Storage Setup
-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ====================================================================

-- 1. Extend study_materials with UI metadata columns (safe additive migration)
ALTER TABLE public.study_materials
  ADD COLUMN IF NOT EXISTS subject_name TEXT,
  ADD COLUMN IF NOT EXISTS author TEXT DEFAULT 'Prof. Anand Kumar',
  ADD COLUMN IF NOT EXISTS file_size TEXT DEFAULT 'PDF',
  ADD COLUMN IF NOT EXISTS badge_label TEXT DEFAULT 'VVI नोट्स',
  ADD COLUMN IF NOT EXISTS badge_color TEXT DEFAULT '#0D9488',
  ADD COLUMN IF NOT EXISTS is_recorded_video BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS format_type TEXT DEFAULT 'all';

-- Allow chapter_number and chapter_name to be optional for general/PDF uploads
ALTER TABLE public.study_materials
  ALTER COLUMN chapter_number SET DEFAULT 1,
  ALTER COLUMN chapter_name SET DEFAULT 'Chapter Notes';

-- 2. Allow Admin Panel writes on live_classes, study_materials, announcements
-- Note: AdminPanel in the app is protected by the Faculty PIN gate.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'live_classes' AND policyname = 'Admin can manage live classes'
  ) THEN
    CREATE POLICY "Admin can manage live classes"
    ON public.live_classes FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'study_materials' AND policyname = 'Admin can manage study materials'
  ) THEN
    CREATE POLICY "Admin can manage study materials"
    ON public.study_materials FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'announcements' AND policyname = 'Admin can manage announcements'
  ) THEN
    CREATE POLICY "Admin can manage announcements"
    ON public.announcements FOR ALL TO public USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 3. Create public Storage bucket for Teacher PDF Uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'study-materials',
  'study-materials',
  true,
  52428800,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 4. Storage RLS Policies for 'study-materials' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read study-materials'
  ) THEN
    CREATE POLICY "Public read study-materials"
    ON storage.objects FOR SELECT TO public
    USING (bucket_id = 'study-materials');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow upload to study-materials'
  ) THEN
    CREATE POLICY "Allow upload to study-materials"
    ON storage.objects FOR INSERT TO public
    WITH CHECK (bucket_id = 'study-materials');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow delete from study-materials'
  ) THEN
    CREATE POLICY "Allow delete from study-materials"
    ON storage.objects FOR DELETE TO public
    USING (bucket_id = 'study-materials');
  END IF;
END $$;
