// Verify a Paystack transaction and credit the promoter wallet (in NGN).
// Called from the client after returning from Paystack checkout.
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
    const supabase = createClient(supabaseUrl, serviceKey);

    const { reference } = await req.json();
    if (!reference) throw new Error('reference required');

    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { 'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}` },
    });
    const v = await verifyRes.json();
    if (!v.status || v.data.status !== 'success') {
      // Mark bookings as failed
      await supabase
        .from('bookings')
        .update({ paystack_status: v.data?.status || 'failed' })
        .eq('paystack_ref', reference);
      throw new Error('Payment not successful');
    }

    // Get bookings tied to this reference (idempotent: skip if already paid)
    const { data: bookings } = await supabase
      .from('bookings')
      .select('*, promoter_groups(group_name)')
      .eq('paystack_ref', reference);

    if (!bookings || bookings.length === 0) throw new Error('No bookings for this reference');

    if (bookings[0].paystack_status === 'success') {
      // Already processed
      return new Response(JSON.stringify({ success: true, already_processed: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Mark all bookings as paid (escrow held with admin until promoter delivers)
    await supabase
      .from('bookings')
      .update({ paystack_status: 'success', status: 'pending' })
      .eq('paystack_ref', reference);

    // Notify each promoter
    const notifiedPromoters = new Set<string>();
    for (const b of bookings) {
      const { data: pp } = await supabase
        .from('promoter_profiles')
        .select('user_id')
        .eq('id', b.promoter_id)
        .maybeSingle();
      if (pp && !notifiedPromoters.has(pp.user_id)) {
        notifiedPromoters.add(pp.user_id);
        await supabase.from('notifications').insert({
          user_id: pp.user_id,
          title: '💸 New Paid Booking',
          message: `A business paid ₦${Number(b.amount).toLocaleString()} via Paystack for "${b.promoter_groups?.group_name || 'a group'}". Check your dashboard.`,
          type: 'booking',
          link: '/promoter/dashboard',
        });
      }
    }

    return new Response(JSON.stringify({ success: true, count: bookings.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('paystack-verify error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
