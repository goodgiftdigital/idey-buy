// Admin creates a Paystack plan, then we save the plan_code on subscription_plans row.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const intervalToPaystack: Record<string, string> = {
  weekly: 'weekly',
  monthly: 'monthly',
  yearly: 'annually',
};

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

    // Verify admin
    const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
    if (!roles?.some((r) => r.role === 'admin')) throw new Error('Admin only');

    const { plan_id } = await req.json();
    const { data: plan } = await supabase.from('subscription_plans').select('*').eq('id', plan_id).single();
    if (!plan) throw new Error('Plan not found');

    const res = await fetch('https://api.paystack.co/plan', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: plan.name,
        amount: Math.round(Number(plan.price_ngn) * 100),
        interval: intervalToPaystack[plan.interval] || 'monthly',
        currency: 'NGN',
      }),
    });
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Paystack plan creation failed');

    await supabase
      .from('subscription_plans')
      .update({ paystack_plan_code: data.data.plan_code })
      .eq('id', plan_id);

    return new Response(JSON.stringify({ success: true, plan_code: data.data.plan_code }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('paystack-create-plan error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
