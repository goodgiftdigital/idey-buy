
-- Add promoter to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'promoter';

-- Add columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS user_type text NOT NULL DEFAULT 'business',
ADD COLUMN IF NOT EXISTS business_name text,
ADD COLUMN IF NOT EXISTS is_promoter boolean NOT NULL DEFAULT false;

-- Promoter profiles
CREATE TABLE public.promoter_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  brand_name text NOT NULL,
  bio text,
  whatsapp_contact text NOT NULL,
  verification_status text NOT NULL DEFAULT 'pending',
  is_verified boolean NOT NULL DEFAULT false,
  engagement_score text NOT NULL DEFAULT 'low',
  availability_days text[] DEFAULT '{}',
  availability_times text,
  total_orders integer NOT NULL DEFAULT 0,
  avg_rating numeric(3,2) NOT NULL DEFAULT 0,
  is_featured boolean NOT NULL DEFAULT false,
  featured_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.promoter_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved promoter profiles" ON public.promoter_profiles
  FOR SELECT USING (verification_status = 'approved' OR user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can create own promoter profile" ON public.promoter_profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own promoter profile" ON public.promoter_profiles
  FOR UPDATE USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete promoter profiles" ON public.promoter_profiles
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_promoter_profiles_updated_at
  BEFORE UPDATE ON public.promoter_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Promoter groups
CREATE TABLE public.promoter_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  promoter_id uuid NOT NULL REFERENCES public.promoter_profiles(id) ON DELETE CASCADE,
  group_name text NOT NULL,
  niche text NOT NULL,
  members_count integer NOT NULL DEFAULT 0,
  avg_views integer NOT NULL DEFAULT 0,
  avg_replies integer NOT NULL DEFAULT 0,
  price_per_post numeric NOT NULL DEFAULT 0,
  proof_screenshots text[] DEFAULT '{}',
  tags text[] DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.promoter_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active groups" ON public.promoter_groups
  FOR SELECT USING (true);

CREATE POLICY "Promoters can create own groups" ON public.promoter_groups
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.promoter_profiles WHERE id = promoter_id AND user_id = auth.uid())
  );

CREATE POLICY "Promoters can update own groups" ON public.promoter_groups
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.promoter_profiles WHERE id = promoter_id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Promoters can delete own groups" ON public.promoter_groups
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.promoter_profiles WHERE id = promoter_id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE TRIGGER update_promoter_groups_updated_at
  BEFORE UPDATE ON public.promoter_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Bookings
CREATE TABLE public.bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id uuid NOT NULL,
  promoter_id uuid NOT NULL REFERENCES public.promoter_profiles(id),
  group_id uuid NOT NULL REFERENCES public.promoter_groups(id),
  ad_content text,
  ad_image_url text,
  status text NOT NULL DEFAULT 'pending',
  amount numeric NOT NULL DEFAULT 0,
  commission numeric NOT NULL DEFAULT 0,
  escrow_released boolean NOT NULL DEFAULT false,
  proof_url text,
  completed_at timestamptz,
  disputed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own bookings" ON public.bookings
  FOR SELECT USING (
    business_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.promoter_profiles WHERE id = promoter_id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Businesses can create bookings" ON public.bookings
  FOR INSERT WITH CHECK (business_id = auth.uid());

CREATE POLICY "Involved parties can update bookings" ON public.bookings
  FOR UPDATE USING (
    business_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.promoter_profiles WHERE id = promoter_id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Reviews
CREATE TABLE public.reviews (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  business_id uuid NOT NULL,
  promoter_id uuid NOT NULL REFERENCES public.promoter_profiles(id),
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reviews" ON public.reviews
  FOR SELECT USING (true);

CREATE POLICY "Business can create review for own booking" ON public.reviews
  FOR INSERT WITH CHECK (
    business_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND business_id = auth.uid() AND status = 'completed')
  );

-- Promotion templates
CREATE TABLE public.promotion_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  content text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.promotion_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active templates" ON public.promotion_templates
  FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage templates" ON public.promotion_templates
  FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update templates" ON public.promotion_templates
  FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete templates" ON public.promotion_templates
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Niche tags
CREATE TABLE public.niche_tags (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.niche_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tags" ON public.niche_tags
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage tags" ON public.niche_tags
  FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update tags" ON public.niche_tags
  FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete tags" ON public.niche_tags
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('ad-content', 'ad-content', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) VALUES ('promoter-proof', 'promoter-proof', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can view ad content" ON storage.objects FOR SELECT USING (bucket_id = 'ad-content');
CREATE POLICY "Authenticated users can upload ad content" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'ad-content' AND auth.role() = 'authenticated');
CREATE POLICY "Anyone can view promoter proof" ON storage.objects FOR SELECT USING (bucket_id = 'promoter-proof');
CREATE POLICY "Authenticated users can upload promoter proof" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'promoter-proof' AND auth.role() = 'authenticated');

-- Seed default niche tags
INSERT INTO public.niche_tags (name, slug) VALUES
  ('Fashion', 'fashion'),
  ('Crypto', 'crypto'),
  ('Betting', 'betting'),
  ('Gadgets', 'gadgets'),
  ('Local Deals', 'local-deals'),
  ('Students', 'students'),
  ('Lagos Deals', 'lagos-deals'),
  ('Real Estate', 'real-estate'),
  ('Health & Fitness', 'health-fitness'),
  ('Food & Drinks', 'food-drinks'),
  ('Music & Entertainment', 'music-entertainment'),
  ('Jobs & Careers', 'jobs-careers')
ON CONFLICT (name) DO NOTHING;

-- Seed default promotion templates
INSERT INTO public.promotion_templates (title, category, content) VALUES
  ('Product Launch', 'Product Sales', '🔥 NEW PRODUCT ALERT! 🔥\n\n{{product_name}} is now available!\n\n✅ {{feature_1}}\n✅ {{feature_2}}\n✅ {{feature_3}}\n\n💰 Price: {{price}}\n\n👉 Order now: {{link}}\n\nLimited stock available! Don''t miss out! 🏃‍♂️'),
  ('Discount Offer', 'Discount Offers', '🎉 MASSIVE DISCOUNT! 🎉\n\n{{discount_percent}}% OFF on {{product_name}}!\n\nWas: {{old_price}}\nNow: {{new_price}}\n\n⏰ Offer ends: {{end_date}}\n\n👉 Shop now: {{link}}\n\nShare with friends! 📲'),
  ('Flash Sale', 'Urgent Promos', '⚡ FLASH SALE - {{hours}} HOURS ONLY! ⚡\n\n{{product_name}} at UNBELIEVABLE prices!\n\n🔥 {{discount}}% OFF everything\n📦 Free delivery on orders above {{min_order}}\n\n👉 {{link}}\n\nDon''t sleep on this! 😴'),
  ('Event Announcement', 'Event Announcements', '📢 EVENT ALERT! 📢\n\n{{event_name}}\n\n📅 Date: {{date}}\n📍 Venue: {{venue}}\n⏰ Time: {{time}}\n\n{{description}}\n\n🎟️ Register: {{link}}\n\nTag someone who needs to see this! 👇');

-- Enable realtime for bookings
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
