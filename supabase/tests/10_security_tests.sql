-- ============================================================================
-- Tests de sécurité RLS / RPC — rejoués en CI après toutes les migrations.
-- Chaque test échoue (exception → psql ON_ERROR_STOP) si une règle laisse passer.
-- ============================================================================
\set ON_ERROR_STOP 1
SET client_min_messages = warning;

CREATE SCHEMA IF NOT EXISTS tests;
GRANT USAGE ON SCHEMA tests TO authenticated, anon;

-- Exécute _sql avec le rôle courant ; réussit si la requête échoue OU n'affecte aucune ligne.
CREATE OR REPLACE FUNCTION tests.expect_denied(_label text, _sql text) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
  BEGIN
    EXECUTE _sql;
    GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'OK   % (refusé : %)', _label, SQLERRM;
    RETURN;
  END;
  IF n = 0 THEN
    RAISE NOTICE 'OK   % (aucune ligne affectée)', _label;
    RETURN;
  END IF;
  RAISE EXCEPTION 'ÉCHEC % : la requête a été acceptée (% ligne(s))', _label, n;
END $$;

CREATE OR REPLACE FUNCTION tests.expect_ok(_label text, _sql text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE _sql;
  RAISE NOTICE 'OK   %', _label;
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'ÉCHEC % : %', _label, SQLERRM;
END $$;

CREATE OR REPLACE FUNCTION tests.assert(_label text, _cond boolean) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF _cond IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC %', _label; END IF;
  RAISE NOTICE 'OK   %', _label;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO authenticated, anon;

CREATE OR REPLACE FUNCTION tests.login(_uid uuid) RETURNS void LANGUAGE sql AS
$$ SELECT set_config('request.jwt.claim.sub', COALESCE(_uid::text, ''), false) $$;
GRANT EXECUTE ON FUNCTION tests.login(uuid) TO authenticated, anon;

SET client_min_messages = notice;

-- ---------------------------------------------------------------------------
-- Jeu de données : admin (a), collecteur + chef de groupe (c), superviseur (b),
-- membre (d), membre désactivé (e)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
 ('00000000-0000-0000-0000-00000000000a', 'admin@cofeel.local', '{"name":"Admin"}'),
 ('00000000-0000-0000-0000-00000000000b', 'sup@cofeel.local',   '{"name":"Superviseur"}'),
 ('00000000-0000-0000-0000-00000000000c', 'col@cofeel.local',   '{"name":"Collecteur"}'),
 ('00000000-0000-0000-0000-00000000000d', 'mem@cofeel.local',   '{"name":"Membre"}'),
 ('00000000-0000-0000-0000-00000000000e', 'off@cofeel.local',   '{"name":"Inactif"}');
UPDATE public.user_roles SET role = 'admin'      WHERE user_id = '00000000-0000-0000-0000-00000000000a';
UPDATE public.user_roles SET role = 'dieuwrigne' WHERE user_id IN ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c');
UPDATE public.profiles SET active = false WHERE user_id = '00000000-0000-0000-0000-00000000000e';

INSERT INTO public.groups (id, name, type, leader_id)
SELECT '44444444-4444-4444-4444-444444444444', 'Groupe Dakar', 'groupe', id
  FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-00000000000c';
UPDATE public.profiles SET group_id = '44444444-4444-4444-4444-444444444444'
 WHERE user_id IN ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d');

INSERT INTO public.events (id, title, start_date, end_date, collector_id, supervisor_id, manager_id)
SELECT '11111111-1111-1111-1111-111111111111', 'Collecte active', current_date, current_date + 30,
  (SELECT id FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-00000000000c'),
  (SELECT id FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-00000000000b'),
  (SELECT id FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-00000000000a');
INSERT INTO public.events (id, title, start_date, end_date, status)
VALUES ('11111111-1111-1111-1111-111111111112', 'Collecte close', current_date - 60, current_date - 30, 'closed');
INSERT INTO public.notifications (id, icon, title, body, target_user_id)
VALUES ('22222222-2222-2222-2222-222222222222', '📢', 'Annonce', 'Réunion vendredi', NULL);

-- ---------------------------------------------------------------------------
\echo '== Membre de base'
SET ROLE authenticated;
SELECT tests.login('00000000-0000-0000-0000-00000000000d');

SELECT tests.expect_ok('Lecture de son profil (pas de récursion RLS)', $$ SELECT count(*) FROM public.profiles $$);
SELECT tests.assert('Le membre voit son profil et celui de son groupe',
  (SELECT count(*) FROM public.profiles) = 2);

SELECT tests.expect_denied('C1 insertion directe d''une contribution validée', $$
  INSERT INTO public.contributions (event_id, user_id, amount, status, collector_ok, supervisor_ok)
  VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000d', 1000000, 'validated', true, true) $$);
SELECT tests.expect_denied('C1 insertion directe même « en attente »', $$
  INSERT INTO public.contributions (event_id, user_id, amount)
  VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000d', 5000) $$);

SELECT tests.expect_ok('Contribution via la RPC create_contribution', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', 5000, 'wave') $$);
SELECT tests.expect_denied('C1 montant négatif via RPC', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', -1500000, 'wave') $$);
SELECT tests.expect_denied('C1 contribution sur événement clôturé', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111112', 5000, 'wave') $$);
SELECT tests.expect_denied('C1 auto-validation par mise à jour', $$
  UPDATE public.contributions SET collector_ok = true, supervisor_ok = true, amount = 999999
   WHERE user_id = '00000000-0000-0000-0000-00000000000d' $$);
SELECT tests.expect_denied('C1 remise à zéro du compteur de rejets', $$
  UPDATE public.contributions SET rejection_count = 0 WHERE user_id = '00000000-0000-0000-0000-00000000000d' $$);
SELECT tests.expect_denied('Validation par un simple membre', $$
  SELECT public.validate_contribution((SELECT id FROM public.contributions LIMIT 1), 'validate_collector') $$);

SELECT tests.expect_denied('E1 modification d''une annonce générale', $$
  UPDATE public.notifications SET title = 'PIRATE' WHERE id = '22222222-2222-2222-2222-222222222222' $$);
SELECT tests.expect_ok('E1 marquer une annonce comme lue (RPC)', $$
  SELECT public.mark_notifications_read(ARRAY['22222222-2222-2222-2222-222222222222']::uuid[]) $$);
SELECT tests.assert('E1 la lecture est propre au membre',
  (SELECT count(*) FROM public.notification_reads) = 1);

SELECT tests.expect_denied('E2 se réactiver ou changer de groupe', $$
  UPDATE public.profiles SET active = true, group_id = NULL
   WHERE user_id = '00000000-0000-0000-0000-00000000000d' $$);
SELECT tests.expect_ok('E2 modifier son nom et son avatar', $$
  UPDATE public.profiles SET name = 'Membre Modifié', avatar = 'MM'
   WHERE user_id = '00000000-0000-0000-0000-00000000000d' $$);

SELECT tests.expect_denied('M3 fausse entrée au journal d''audit', $$
  INSERT INTO public.audit_logs (user_id, action, entity_type)
  VALUES ('00000000-0000-0000-0000-00000000000d', 'contribution.validate_supervisor', 'contribution') $$);
SELECT tests.expect_denied('Auto-promotion admin', $$
  INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-0000-0000-00000000000d', 'admin') $$);
SELECT tests.expect_denied('Lecture des codes OTP', $$ SELECT * FROM public.otp_codes $$);
SELECT tests.expect_denied('Création d''invitation sans être chef de groupe', $$
  INSERT INTO public.invitations (created_by, role, group_id)
  VALUES ('00000000-0000-0000-0000-00000000000d', 'taloube', '44444444-4444-4444-4444-444444444444') $$);

-- ---------------------------------------------------------------------------
\echo '== Membre désactivé'
SELECT tests.login('00000000-0000-0000-0000-00000000000e');
SELECT tests.expect_denied('Compte inactif ne peut pas contribuer', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', 5000, 'wave') $$);

-- ---------------------------------------------------------------------------
\echo '== Collecteur, chef du Groupe Dakar'
SELECT tests.login('00000000-0000-0000-0000-00000000000c');
SELECT tests.expect_denied('C3 invitation super_admin par un chef de groupe', $$
  INSERT INTO public.invitations (created_by, role, group_id)
  VALUES ('00000000-0000-0000-0000-00000000000c', 'super_admin', '44444444-4444-4444-4444-444444444444') $$);
SELECT tests.expect_denied('C3 invitation admin par un chef de groupe', $$
  INSERT INTO public.invitations (created_by, role, group_id)
  VALUES ('00000000-0000-0000-0000-00000000000c', 'admin', '44444444-4444-4444-4444-444444444444') $$);
SELECT tests.expect_ok('C3 invitation taloube dans son groupe', $$
  INSERT INTO public.invitations (created_by, role, group_id)
  VALUES ('00000000-0000-0000-0000-00000000000c', 'taloube', '44444444-4444-4444-4444-444444444444') $$);

SELECT tests.expect_ok('Contribution du collecteur lui-même', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', 7000, 'especes') $$);
SELECT tests.expect_denied('Séparation des tâches : valider sa propre contribution', $$
  SELECT public.validate_contribution(
    (SELECT id FROM public.contributions WHERE user_id = '00000000-0000-0000-0000-00000000000c'), 'validate_collector') $$);
SELECT tests.expect_ok('Validation collecteur de la contribution du membre', $$
  SELECT public.validate_contribution(
    (SELECT id FROM public.contributions WHERE user_id = '00000000-0000-0000-0000-00000000000d'), 'validate_collector') $$);
SELECT tests.expect_denied('Double validation collecteur', $$
  SELECT public.validate_contribution(
    (SELECT id FROM public.contributions WHERE user_id = '00000000-0000-0000-0000-00000000000d'), 'validate_collector') $$);

-- ---------------------------------------------------------------------------
\echo '== Superviseur'
SELECT tests.login('00000000-0000-0000-0000-00000000000b');
SELECT tests.expect_ok('Validation superviseur', $$
  SELECT public.validate_contribution(
    (SELECT id FROM public.contributions WHERE user_id = '00000000-0000-0000-0000-00000000000d'), 'validate_supervisor') $$);
SELECT tests.expect_denied('Rejet d''une contribution déjà validée', $$
  SELECT public.validate_contribution(
    (SELECT id FROM public.contributions WHERE user_id = '00000000-0000-0000-0000-00000000000d'), 'reject', 'test') $$);

-- ---------------------------------------------------------------------------
\echo '== Anonyme'
SET ROLE anon;
SELECT tests.login(NULL);
SELECT tests.expect_denied('Anonyme : lecture des contributions', $$ SELECT * FROM public.contributions $$);
SELECT tests.expect_denied('Anonyme : RPC create_contribution', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', 5000, 'wave') $$);

-- ---------------------------------------------------------------------------
\echo '== Contrôles côté serveur'
RESET ROLE;
SELECT tests.assert('Total de l''événement = seule contribution validée (5 000 F)',
  (SELECT total_collected FROM public.events WHERE id = '11111111-1111-1111-1111-111111111111') = 5000);
SELECT tests.assert('Un seul trigger de recalcul du total par événement',
  (SELECT count(*) FROM pg_trigger WHERE tgrelid = 'public.contributions'::regclass
    AND tgfoid = 'public.sync_event_total_collected'::regproc) = 1);
SELECT tests.assert('M4 libellé EUR dans les notifications',
  public.fmt_contribution_amount(32798, 'EUR', 50) = '50.00 EUR (32,798 F)'
  OR public.fmt_contribution_amount(32798, 'EUR', 50) LIKE '50%EUR (32%798 F)');
SELECT tests.assert('Validation superviseur journalisée côté serveur',
  EXISTS (SELECT 1 FROM public.audit_logs WHERE action = 'contribution.validate_supervisor'));

-- C6 : avec le push configuré, une contribution doit toujours passer
INSERT INTO public.app_config (key, value) VALUES
  ('push_function_url', 'https://example.test/functions/v1/send-push-notification'),
  ('push_hook_secret', 'secret');
SET ROLE authenticated;
SELECT tests.login('00000000-0000-0000-0000-00000000000d');
SELECT tests.expect_ok('C6 contribution avec notifications push activées', $$
  SELECT public.create_contribution('11111111-1111-1111-1111-111111111111', 3000, 'orange_money') $$);
RESET ROLE;
SELECT tests.assert('C6 la notification push a bien été envoyée à pg_net',
  (SELECT count(*) FROM net.calls) >= 1);

\echo '== Tous les tests de sécurité sont passés'
