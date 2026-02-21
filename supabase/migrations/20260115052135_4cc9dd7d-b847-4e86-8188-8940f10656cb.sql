-- Add user_id column to text_lists table
ALTER TABLE public.text_lists 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id column to app_settings table
ALTER TABLE public.app_settings 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Drop existing public RLS policies on text_lists
DROP POLICY IF EXISTS "Allow public delete on text_lists" ON public.text_lists;
DROP POLICY IF EXISTS "Allow public insert on text_lists" ON public.text_lists;
DROP POLICY IF EXISTS "Allow public read on text_lists" ON public.text_lists;
DROP POLICY IF EXISTS "Allow public update on text_lists" ON public.text_lists;

-- Drop existing public RLS policies on app_settings
DROP POLICY IF EXISTS "Allow public insert on app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "Allow public read on app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "Allow public update on app_settings" ON public.app_settings;

-- Create secure RLS policies for text_lists
CREATE POLICY "Users can view their own text lists"
ON public.text_lists FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own text lists"
ON public.text_lists FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own text lists"
ON public.text_lists FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own text lists"
ON public.text_lists FOR DELETE
USING (auth.uid() = user_id);

-- Create secure RLS policies for app_settings
CREATE POLICY "Users can view their own settings"
ON public.app_settings FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own settings"
ON public.app_settings FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own settings"
ON public.app_settings FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own settings"
ON public.app_settings FOR DELETE
USING (auth.uid() = user_id);