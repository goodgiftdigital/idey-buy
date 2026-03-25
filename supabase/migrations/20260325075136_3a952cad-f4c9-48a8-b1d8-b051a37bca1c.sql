-- Add unique constraint on admin_settings key if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'admin_settings_key_unique') THEN
    ALTER TABLE public.admin_settings ADD CONSTRAINT admin_settings_key_unique UNIQUE (key);
  END IF;
END $$;

-- Insert default admin settings
INSERT INTO public.admin_settings (key, value) VALUES
  ('listing_credit_cost', '2'),
  ('feature_credit_cost', '5'),
  ('feature_duration_days', '7'),
  ('daily_login_credits', '1'),
  ('share_earn_credits', '1'),
  ('ad_creator_enabled', 'false')
ON CONFLICT (key) DO NOTHING;

-- Insert default categories if table is empty
INSERT INTO public.categories (name, icon, description)
SELECT * FROM (VALUES
  ('Business & Finance', '💼', 'Trading, investment, business & entrepreneurship groups'),
  ('Entertainment & Lifestyle', '🎬', 'Movies, music, comedy, fashion & lifestyle groups'),
  ('Education & Tech', '📚', 'Learning, coding, technology & academic groups'),
  ('Religion & Community', '🕌', 'Faith-based, community & social groups')
) AS v(name, icon, description)
WHERE NOT EXISTS (SELECT 1 FROM public.categories LIMIT 1);