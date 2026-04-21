// Paystack webhook — verifies signature, processes charge.success, subscription events.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHmac } from 'node:crypto';

Deno.serve(async (req) => {
  try {
    const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!PAYSTACK_SECRET_KEY) return new Response('not configured', { status: 500 });

    const body = await req.text();
    const signature = req.headers.get('x-paystack-signature') || '';
    const expected = createHmac('sha512', PAYSTACK_SECRET_KEY).update(body).digest('hex');
    if (signature !== expected) return new Response('invalid signature', { status: 401 });

    const event = JSON.parse(body);
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    if (event.event === 'charge.success') {
      const meta = event.data.metadata || {};
      // Booking payment
      if (Array.isArray(meta.booking_ids)) {
        await supabase
          .from('bookings')
          .update({ paystack_status: 'success' })
          .in('id', meta.booking_ids);
      }
      // Subscription payment
      if (meta.type === 'promoter_subscription' && meta.user_id && meta.plan_id) {
        const { data: plan } = await supabase.from('subscription_plans').select('interval').eq('id', meta.plan_id).single();
        const expires = new Date();
        const i = plan?.interval || 'monthly';
        if (i === 'weekly') expires.setDate(expires.getDate() + 7);
        else if (i === 'yearly') expires.setFullYear(expires.getFullYear() + 1);
        else expires.setMonth(expires.getMonth() + 1);

        await supabase
          .from('promoter_subscriptions')
          .update({
            status: 'active',
            started_at: new Date().toISOString(),
            expires_at: expires.toISOString(),
            paystack_customer_code: event.data.customer?.customer_code,
          })
          .eq('promoter_user_id', meta.user_id)
          .eq('plan_id', meta.plan_id)
          .eq('status', 'pending');

        await supabase.from('notifications').insert({
          user_id: meta.user_id,
          title: '✅ Subscription Active',
          message: 'Your premium promoter subscription is now active. You can now configure your own Paystack credentials.',
          type: 'system',
          link: '/promoter/dashboard',
        });
      }
    }

    if (event.event === 'subscription.disable' || event.event === 'subscription.not_renew') {
      const customer_code = event.data.customer?.customer_code;
      if (customer_code) {
        await supabase
          .from('promoter_subscriptions')
          .update({ status: 'cancelled' })
          .eq('paystack_customer_code', customer_code);
      }
    }

    return new Response('ok', { status: 200 });
  } catch (err) {
    console.error('paystack-webhook error:', err);
    return new Response('error', { status: 500 });
  }
});
