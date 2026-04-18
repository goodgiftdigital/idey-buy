-- Drop legacy group-selling system
DROP TRIGGER IF EXISTS notify_sponsored_listing_trigger ON public.group_listings;
DROP FUNCTION IF EXISTS public.notify_sponsored_listing() CASCADE;
DROP TABLE IF EXISTS public.share_earnings CASCADE;
DROP TABLE IF EXISTS public.group_listings CASCADE;