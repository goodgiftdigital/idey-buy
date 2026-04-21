// Initialize a Paystack transaction for a booking (or batch of bookings).
// Returns authorization_url so the client can redirect to Paystack checkout.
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

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization header');

    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: { user }, error: uErr } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (uErr || !user) throw new Error('Unauthorized');

    const { booking_ids, total_ngn, callback_url } = await req.json();
    if (!Array.isArray(booking_ids) || booking_ids.length === 0) throw new Error('booking_ids required');
    if (!total_ngn || total_ngn < 100) throw new Error('Invalid amount (min ₦100)');

    const reference = `bk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(Number(total_ngn) * 100), // kobo
        reference,
        callback_url,
        metadata: {
          booking_ids,
          user_id: user.id,
        },
      }),
    });
    const initData = await initRes.json();
    if (!initData.status) throw new Error(initData.message || 'Paystack init failed');

    // Save the reference on each booking
    await supabase
      .from('bookings')
      .update({ paystack_ref: reference, paystack_status: 'pending', payment_method: 'paystack' })
      .in('id', booking_ids);

    return new Response(
      JSON.stringify({
        authorization_url: initData.data.authorization_url,
        reference,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('paystack-init error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
