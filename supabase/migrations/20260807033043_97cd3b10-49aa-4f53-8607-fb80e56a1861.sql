
-- 1. Invitations: no anonymous access
REVOKE ALL ON public.invitations FROM anon;

-- 2. Contributions: frontend can never write status directly
DROP POLICY IF EXISTS "Collectors can update contributions" ON public.contributions;
CREATE POLICY "Owners can fix rejected contributions"
ON public.contributions FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND status IN ('rejected','pending_collector') AND rejection_count < 3)
WITH CHECK (auth.uid() = user_id AND status IN ('rejected','pending_collector'));
CREATE POLICY "Admins can update contributions"
ON public.contributions FOR UPDATE TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- 3. Notifications: only admins may create (triggers use SECURITY DEFINER)
DROP POLICY IF EXISTS "Admins and system insert notifications" ON public.notifications;
CREATE POLICY "Only admins insert notifications"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (public.is_admin(auth.uid()));

-- 4. Push subscriptions: authenticated only
DROP POLICY IF EXISTS "Users can view own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can insert own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can update own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "psub_select" ON public.push_subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "psub_insert" ON public.push_subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "psub_update" ON public.push_subscriptions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "psub_delete" ON public.push_subscriptions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 5. Internal server-only config store
CREATE TABLE IF NOT EXISTS public.app_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.app_config TO service_role;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
-- no policies: unreachable from anon/authenticated by design

-- 6. Push dispatch trigger on notification insert
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.dispatch_push_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_url text;
  v_secret text;
BEGIN
  SELECT value INTO v_url FROM public.app_config WHERE key = 'push_function_url';
  SELECT value INTO v_secret FROM public.app_config WHERE key = 'push_hook_secret';
  IF v_url IS NULL OR v_secret IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM extensions.net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type','application/json','x-push-hook-secret', v_secret),
    body := jsonb_build_object(
      'notification_id', NEW.id,
      'target_user_id', NEW.target_user_id,
      'title', NEW.title,
      'body', NEW.body,
      'icon', NEW.icon
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dispatch_push ON public.notifications;
CREATE TRIGGER trg_dispatch_push
AFTER INSERT ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.dispatch_push_notification();
