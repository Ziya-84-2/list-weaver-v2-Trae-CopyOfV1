-- Create table for storing text lists
CREATE TABLE public.text_lists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  list_id TEXT NOT NULL UNIQUE, -- matches the app's internal id
  name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  lines TEXT[] NOT NULL DEFAULT '{}',
  time_interval INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for app settings (single row)
CREATE TABLE public.app_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  start_from_line INTEGER NOT NULL DEFAULT 1,
  merge_all_at_once BOOLEAN NOT NULL DEFAULT false,
  file_transition_interval INTEGER NOT NULL DEFAULT 500,
  cycle_interval INTEGER NOT NULL DEFAULT 1000,
  repeat_on_completion BOOLEAN NOT NULL DEFAULT false,
  selected_file_ids TEXT[] NOT NULL DEFAULT '{}',
  files_collapsed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Allow public access since this is a utility app without auth
ALTER TABLE public.text_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Public read/write policies for text_lists
CREATE POLICY "Allow public read on text_lists" 
ON public.text_lists 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert on text_lists" 
ON public.text_lists 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update on text_lists" 
ON public.text_lists 
FOR UPDATE 
USING (true);

CREATE POLICY "Allow public delete on text_lists" 
ON public.text_lists 
FOR DELETE 
USING (true);

-- Public read/write policies for app_settings
CREATE POLICY "Allow public read on app_settings" 
ON public.app_settings 
FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert on app_settings" 
ON public.app_settings 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public update on app_settings" 
ON public.app_settings 
FOR UPDATE 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_text_lists_updated_at
BEFORE UPDATE ON public.text_lists
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();