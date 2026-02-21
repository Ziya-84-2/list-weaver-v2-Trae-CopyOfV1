-- Add auto-clean settings to app_settings table
ALTER TABLE public.app_settings 
ADD COLUMN auto_clean_enabled boolean NOT NULL DEFAULT false,
ADD COLUMN max_rows integer NOT NULL DEFAULT 1000;