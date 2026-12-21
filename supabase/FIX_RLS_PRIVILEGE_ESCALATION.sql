-- Migration: Harden RLS policies against self-role escalation and anonymous scraping.
-- Safe and idempotent across all schema versions. Run in Supabase SQL Editor.

-- Ensure RLS is enabled on target tables.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

-- 1. Drop ALL legacy/duplicate policies on public.profiles and public.leaderboard
--    so no permissive policy (such as profiles_update or leaderboard_update_service) remains active.
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('profiles', 'leaderboard')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;
END $$;

-- 2. Restrict profiles SELECT to authenticated users instead of public anon scraping.
CREATE POLICY "profiles_select" ON public.profiles
    FOR SELECT
    TO authenticated
    USING (true);

-- 3. Restrict self-insert to siswa role only (guru accounts must be created via server admin route).
CREATE POLICY "profiles_insert" ON public.profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (
        (select auth.uid()) = id
        AND role = 'siswa'
    );

-- 4. Prevent privilege escalation: a user updating their own profile cannot alter their role.
CREATE POLICY "profiles_update" ON public.profiles
    FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = id)
    WITH CHECK (
        (select auth.uid()) = id
        AND role IS NOT DISTINCT FROM (
            SELECT p.role FROM public.profiles p WHERE p.id = (select auth.uid())
        )
    );

-- 5. Allow leaderboard read for authenticated users only.
--    All leaderboard writes are performed server-side via service_role (bypasses RLS).
CREATE POLICY "leaderboard_select" ON public.leaderboard
    FOR SELECT
    TO authenticated
    USING (true);

-- 6. Lock search_path on SECURITY DEFINER / trigger functions in public schema ONLY IF they exist and are owned by current role.
DO $$
DECLARE
    fn RECORD;
BEGIN
    FOR fn IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
          AND (
              p.proname IN ('handle_updated_at', 'update_leaderboard_on_submission')
              OR p.prosecdef = true
          )
    LOOP
        BEGIN
            EXECUTE format('ALTER FUNCTION %s SET search_path = public', fn.sig);
        EXCEPTION
            WHEN insufficient_privilege THEN
                RAISE NOTICE 'Skipping function % due to ownership privilege', fn.sig;
        END;
    END LOOP;
END $$;

-- 7. Verify resulting policies on profiles and leaderboard.
SELECT tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'leaderboard')
ORDER BY tablename, cmd, policyname;
