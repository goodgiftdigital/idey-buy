
ALTER TABLE public.promoter_groups ADD COLUMN IF NOT EXISTS group_link TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS posted_proof_link TEXT;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'credits';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS paystack_ref TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS paystack_status TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wallet_balance NUMERIC NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_user_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own withdrawals" ON public.withdrawal_requests;
CREATE POLICY "Users view own withdrawals" ON public.withdrawal_requests FOR SELECT
USING (promoter_user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Users create own withdrawal" ON public.withdrawal_requests;
CREATE POLICY "Users create own withdrawal" ON public.withdrawal_requests FOR INSERT
WITH CHECK (promoter_user_id = auth.uid());

DROP POLICY IF EXISTS "Admin updates withdrawals" ON public.withdrawal_requests;
CREATE POLICY "Admin updates withdrawals" ON public.withdrawal_requests FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

DROP TRIGGER IF EXISTS update_withdrawal_requests_updated_at ON public.withdrawal_requests;
CREATE TRIGGER update_withdrawal_requests_updated_at
BEFORE UPDATE ON public.withdrawal_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  interval TEXT NOT NULL CHECK (interval IN ('weekly','monthly','yearly')),
  price_ngn NUMERIC NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  paystack_plan_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone view active plans" ON public.subscription_plans;
CREATE POLICY "Anyone view active plans" ON public.subscription_plans FOR SELECT
USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admin manage plans insert" ON public.subscription_plans;
CREATE POLICY "Admin manage plans insert" ON public.subscription_plans FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admin manage plans update" ON public.subscription_plans;
CREATE POLICY "Admin manage plans update" ON public.subscription_plans FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admin manage plans delete" ON public.subscription_plans;
CREATE POLICY "Admin manage plans delete" ON public.subscription_plans FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

DROP TRIGGER IF EXISTS update_subscription_plans_updated_at ON public.subscription_plans;
CREATE TRIGGER update_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.promoter_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_user_id UUID NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  paystack_subscription_code TEXT,
  paystack_customer_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.promoter_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Promoter view own sub" ON public.promoter_subscriptions;
CREATE POLICY "Promoter view own sub" ON public.promoter_subscriptions FOR SELECT
USING (promoter_user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Promoter create own sub" ON public.promoter_subscriptions;
CREATE POLICY "Promoter create own sub" ON public.promoter_subscriptions FOR INSERT
WITH CHECK (promoter_user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Promoter or admin update sub" ON public.promoter_subscriptions;
CREATE POLICY "Promoter or admin update sub" ON public.promoter_subscriptions FOR UPDATE
USING (promoter_user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

DROP TRIGGER IF EXISTS update_promoter_subscriptions_updated_at ON public.promoter_subscriptions;
CREATE TRIGGER update_promoter_subscriptions_updated_at
BEFORE UPDATE ON public.promoter_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS paystack_subaccount_code TEXT;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS paystack_public_key TEXT;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS bank_account TEXT;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS account_name TEXT;

ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS banned_reason TEXT;
ALTER TABLE public.promoter_profiles ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ;

DROP POLICY IF EXISTS "Anyone can view approved promoter profiles" ON public.promoter_profiles;
DROP POLICY IF EXISTS "Anyone can view approved non-banned promoter profiles" ON public.promoter_profiles;
CREATE POLICY "Anyone can view approved non-banned promoter profiles"
ON public.promoter_profiles FOR SELECT
USING (
  ((verification_status = 'approved'::text) AND (is_banned = false))
  OR (user_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
);

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS ggd_published BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS ggd_ad_id TEXT;

ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.bookings REPLICA IDENTITY FULL;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
