// Promoter starts a Paystack subscription. Initializes a transaction with the chosen plan.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!PAYSTACK_SECRET_KEY) throw new Error('PAYSTACK_SECRET_KEY not configured');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error('Unauthorized');

    const { plan_id, callback_url } = await req.json();
    const { data: plan } = await supabase.from('subscription_plans').select('*').eq('id', plan_id).single();
    if (!plan || !plan.paystack_plan_code) throw new Error('Plan not configured for Paystack yet');

    const reference = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(Number(plan.price_ngn) * 100),
        plan: plan.paystack_plan_code,
        reference,
        callback_url,
        metadata: { plan_id, user_id: user.id, type: 'promoter_subscription' },
      }),
    });
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Paystack subscribe init failed');

    // Upsert pending subscription
    await supabase.from('promoter_subscriptions').insert({
      promoter_user_id: user.id,
      plan_id,
      status: 'pending',
    });

    return new Response(
      JSON.stringify({ authorization_url: data.data.authorization_url, reference }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('paystack-subscribe error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
