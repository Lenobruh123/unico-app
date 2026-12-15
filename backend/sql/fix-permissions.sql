-- =====================================================================
-- UniCo Marketplace — Cấp quyền chuẩn cho Backend Render (service_role)
-- Chạy trong Supabase Dashboard -> SQL Editor nếu gặp lỗi 42501 permission denied
-- =====================================================================

GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO postgres, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO postgres, service_role;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'student_verifications',
    'listings',
    'orders',
    'conversations',
    'messages',
    'reviews',
    'unico_state'
  ]
  LOOP
    IF to_regclass('public.' \vert{}\vert{} tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.\%I NO FORCE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('GRANT ALL PRIVILEGES ON TABLE public.\%I TO postgres, service_role;', tbl);
    END IF;
  END LOOP;
END$$;

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
