CREATE TABLE public.platform_ads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  target_url TEXT NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 7,
  credit_cost INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  ggd_ad_id TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ads and active ads"
ON public.platform_ads FOR SELECT TO authenticated
USING (user_id = auth.uid() OR status = 'active' OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can create own ads"
ON public.platform_ads FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users and admins can update ads"
ON public.platform_ads FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users and admins can delete ads"
ON public.platform_ads FOR DELETE TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_platform_ads_updated_at
BEFORE UPDATE ON public.platform_ads
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();