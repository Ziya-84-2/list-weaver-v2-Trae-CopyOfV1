-- 1. Clean up orphan rows where user_id is NULL
DELETE FROM public.app_settings WHERE user_id IS NULL;

-- 2. Make user_id NOT NULL and set default to auth.uid()
ALTER TABLE public.app_settings 
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN user_id SET DEFAULT auth.uid();

-- 3. Drop existing RLS policies and recreate them with explicit (auth.uid() = user_id)
DROP POLICY IF EXISTS "Users can view their own settings" ON public.app_settings;
DROP POLICY IF EXISTS "Users can insert their own settings" ON public.app_settings;
DROP POLICY IF EXISTS "Users can update their own settings" ON public.app_settings;
DROP POLICY IF EXISTS "Users can delete their own settings" ON public.app_settings;

-- 4. Create new RLS policies with explicit checks
CREATE POLICY "Users can view their own settings" 
ON public.app_settings 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own settings" 
ON public.app_settings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own settings" 
ON public.app_settings 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own settings" 
ON public.app_settings 
FOR DELETE 
USING (auth.uid() = user_id);