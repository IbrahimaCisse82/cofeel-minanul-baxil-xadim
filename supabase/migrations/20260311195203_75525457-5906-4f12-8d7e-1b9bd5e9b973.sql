
-- ══════════════════════════════════════════════════════════════════
-- COFEEL MINANUL BAXIL XADIM — Full Database Schema
-- ══════════════════════════════════════════════════════════════════

-- 1. Role enum
CREATE TYPE public.app_role AS ENUM (
  'super_admin',
  'admin',
  'dieuwrigne_universelle',
  'dieuwrigne_dynamique',
  'dieuwrigne_pilote',
  'dieuwrigne_polyvant',
  'dieuwrigne',
  'taloube'
);

-- 2. Contribution status enum
CREATE TYPE public.contribution_status AS ENUM (
  'pending_collector',
  'pending_supervisor',
  'validated',
  'rejected'
);

-- 3. Payment method enum
CREATE TYPE public.payment_method AS ENUM (
  'wave',
  'orange_money',
  'especes',
  'virement'
);

-- 4. Group type enum
CREATE TYPE public.group_type AS ENUM ('groupe', 'daara');

-- 5. Event status enum
CREATE TYPE public.event_status AS ENUM ('active', 'closed');

-- ══════════════════════════════════════════════════════════════════
-- UTILITY FUNCTION
-- ══════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ══════════════════════════════════════════════════════════════════
-- TABLES
-- ══════════════════════════════════════════════════════════════════

-- Groups table
CREATE TABLE public.groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type public.group_type NOT NULL DEFAULT 'groupe',
  leader_id UUID,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  avatar TEXT,
  group_id UUID REFERENCES public.groups(id) ON DELETE SET NULL,
  daara_id UUID REFERENCES public.groups(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add leader FK to groups
ALTER TABLE public.groups
  ADD CONSTRAINT fk_groups_leader FOREIGN KEY (leader_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- User roles table (separate from profiles per security requirements)
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Events table
CREATE TABLE public.events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status public.event_status NOT NULL DEFAULT 'active',
  manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  collector_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  supervisor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  total_collected BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Event objectives
CREATE TABLE public.event_objectives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount BIGINT NOT NULL DEFAULT 0,
  collected BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Personal objectives
CREATE TABLE public.personal_objectives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount BIGINT NOT NULL DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Contributions
CREATE TABLE public.contributions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  objective_id UUID REFERENCES public.event_objectives(id) ON DELETE SET NULL,
  personal_obj_id UUID REFERENCES public.personal_objectives(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  method public.payment_method NOT NULL DEFAULT 'wave',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  time TIME NOT NULL DEFAULT CURRENT_TIME,
  screenshot_name TEXT,
  status public.contribution_status NOT NULL DEFAULT 'pending_collector',
  collector_ok BOOLEAN NOT NULL DEFAULT false,
  supervisor_ok BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Daily validations
CREATE TABLE public.daily_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total BIGINT NOT NULL DEFAULT 0,
  validated_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  validated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, date)
);

-- Notifications
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  icon TEXT,
  title TEXT NOT NULL,
  body TEXT,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ══════════════════════════════════════════════════════════════════
-- ENABLE RLS ON ALL TABLES
-- ══════════════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ══════════════════════════════════════════════════════════════════
-- SECURITY DEFINER FUNCTIONS
-- ══════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('super_admin', 'admin')
  )
$$;

-- ══════════════════════════════════════════════════════════════════
-- RLS POLICIES
-- ══════════════════════════════════════════════════════════════════

CREATE POLICY "Profiles viewable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Roles viewable by authenticated" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins update roles" ON public.user_roles FOR UPDATE TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins delete roles" ON public.user_roles FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Groups viewable by authenticated" ON public.groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert groups" ON public.groups FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins update groups" ON public.groups FOR UPDATE TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins delete groups" ON public.groups FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Events viewable by authenticated" ON public.events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert events" ON public.events FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins update events" ON public.events FOR UPDATE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Objectives viewable by authenticated" ON public.event_objectives FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert objectives" ON public.event_objectives FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins update objectives" ON public.event_objectives FOR UPDATE TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins delete objectives" ON public.event_objectives FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Personal objectives viewable" ON public.personal_objectives FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create own personal objectives" ON public.personal_objectives FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own personal objectives" ON public.personal_objectives FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own personal objectives" ON public.personal_objectives FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Contributions viewable by authenticated" ON public.contributions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create own contributions" ON public.contributions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Contributions updatable by authenticated" ON public.contributions FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Daily validations viewable" ON public.daily_validations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create daily validations" ON public.daily_validations FOR INSERT TO authenticated WITH CHECK (auth.uid() = validated_by);

CREATE POLICY "Notifications viewable by target" ON public.notifications FOR SELECT TO authenticated USING (target_user_id IS NULL OR target_user_id = auth.uid());
CREATE POLICY "Authenticated insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (target_user_id IS NULL OR target_user_id = auth.uid());

-- ══════════════════════════════════════════════════════════════════
-- TRIGGERS
-- ══════════════════════════════════════════════════════════════════

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON public.groups FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_event_objectives_updated_at BEFORE UPDATE ON public.event_objectives FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_personal_objectives_updated_at BEFORE UPDATE ON public.personal_objectives FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_contributions_updated_at BEFORE UPDATE ON public.contributions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ══════════════════════════════════════════════════════════════════
-- AUTO-CREATE PROFILE + DEFAULT ROLE ON SIGNUP
-- ══════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, email, avatar)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    UPPER(LEFT(COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), 2))
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'taloube');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ══════════════════════════════════════════════════════════════════
-- INDEXES
-- ══════════════════════════════════════════════════════════════════

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_contributions_event_id ON public.contributions(event_id);
CREATE INDEX idx_contributions_user_id ON public.contributions(user_id);
CREATE INDEX idx_event_objectives_event_id ON public.event_objectives(event_id);
CREATE INDEX idx_personal_objectives_user_id ON public.personal_objectives(user_id);
CREATE INDEX idx_personal_objectives_event_id ON public.personal_objectives(event_id);
CREATE INDEX idx_notifications_target ON public.notifications(target_user_id);
CREATE INDEX idx_daily_validations_event_id ON public.daily_validations(event_id);
