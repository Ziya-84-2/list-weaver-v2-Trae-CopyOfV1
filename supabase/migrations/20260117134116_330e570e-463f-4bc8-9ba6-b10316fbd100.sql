-- 1. Clean up orphan rows where user_id is NULL
DELETE FROM public.text_lists WHERE user_id IS NULL;

-- 2. Make user_id NOT NULL and set default to auth.uid()
ALTER TABLE public.text_lists 
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN user_id SET DEFAULT auth.uid();