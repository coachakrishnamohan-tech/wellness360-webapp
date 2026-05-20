-- Wellness360 Supabase SQL DDL Schema Setup Script
-- Paste this script directly in your Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- 1. Create Profiles Table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'customer' CHECK (role IN ('admin', 'associate', 'customer')),
  coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE
);

-- 2. Create Diet Plans Table
CREATE TABLE public.diets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'snack_morning', 'lunch', 'snack_evening', 'dinner')),
  meal_name TEXT NOT NULL,
  calories INTEGER DEFAULT 0,
  protein INTEGER DEFAULT 0,
  instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Create Workout Routines Table
-- user_id can be UUID or 'all' to support global workout templates
CREATE TABLE public.workouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  date DATE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  exercises JSONB NOT NULL, -- list of exercises [{name, reps, sets}]
  difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  video_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. Create Zoom Meetings Table
CREATE TABLE public.meetings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  meeting_url TEXT NOT NULL,
  passcode TEXT,
  scheduled_time TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 5. Create Progress Logs Table
CREATE TABLE public.progress_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  weight NUMERIC(5,2) NOT NULL,
  chest_inch NUMERIC(4,1),
  waist_inch NUMERIC(4,1),
  hips_inch NUMERIC(4,1),
  photo_url TEXT, -- base64 representation or URL bucket link
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. Create Notifications Table
CREATE TABLE public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- -------------------------------------------------------------
-- REGISTRATION SYNC TRIGGER
-- -------------------------------------------------------------
-- Automatically synchronizes public.profiles row whenever a user signs up on auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Wellness Client'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-create trigger safely
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- -------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (RLS)
-- -------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- POLICIES (RLS Rules)
-- -------------------------------------------------------------

-- Profiles Policies
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update their own profiles"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Admins/Coaches can update profiles"
  ON public.profiles FOR ALL TO authenticated 
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('admin', 'associate')
  );

-- Diets Policies
CREATE POLICY "Diets are viewable by target clients"
  ON public.diets FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Diets are manageable by coaches/admins"
  ON public.diets FOR ALL TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'associate')
    )
  );

-- Workouts Policies
CREATE POLICY "Workouts are viewable by clients or if global templates"
  ON public.workouts FOR SELECT TO authenticated 
  USING (user_id = 'all' OR user_id = auth.uid()::text);

CREATE POLICY "Workouts are manageable by coaches/admins"
  ON public.workouts FOR ALL TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'associate')
    )
  );

-- Meetings Policies
CREATE POLICY "Meetings are viewable by authenticated users"
  ON public.meetings FOR SELECT TO authenticated USING (true);

CREATE POLICY "Meetings are manageable by coaches/admins"
  ON public.meetings FOR ALL TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'associate')
    )
  );

-- Progress Logs Policies
CREATE POLICY "Clients can view and manage their own progress logs"
  ON public.progress_logs FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Coaches/Admins can view progress logs of all clients"
  ON public.progress_logs FOR SELECT TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'associate')
    )
  );

-- Notifications Policies
CREATE POLICY "Notifications are viewable/manageable by recipient"
  ON public.notifications FOR ALL TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Notifications can be created by coaches/admins"
  ON public.notifications FOR INSERT TO authenticated 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'associate')
    )
  );
