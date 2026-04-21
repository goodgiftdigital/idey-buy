// Push a paid booking's ad content to the GGD Ad Network using the admin's GGD API key.
// Costs the business credits (configurable). Marks the booking ggd_published.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error('Unauthorized');

    const { booking_id, duration_days = 7, target_url } = await req.json();
    if (!booking_id) throw new Error('booking_id required');

    const { data: booking } = await supabase.from('bookings').select('*').eq('id', booking_id).single();
    if (!booking) throw new Error('Booking not found');
    if (booking.business_id !== user.id) throw new Error('Not your booking');
    if (booking.ggd_published) throw new Error('Already published to GGD');

    // Get GGD API key from admin_settings
    const { data: keySetting } = await supabase
      .from('admin_settings').select('value').eq('key', 'ggd_api_key').maybeSingle();
    if (!keySetting?.value) throw new Error('GGD API key not configured');

    // Get credit cost from settings (default 5 credits per push)
    const { data: costSetting } = await supabase
      .from('admin_settings').select('value').eq('key', 'ggd_publish_credit_cost').maybeSingle();
    const cost = parseInt(costSetting?.value || '5');

    // Charge business credits
    const { data: profile } = await supabase.from('profiles').select('credit_balance').eq('id', user.id).single();
    if (!profile || profile.credit_balance < cost) throw new Error(`Insufficient credits. Need ${cost}.`);
    await supabase.from('profiles').update({ credit_balance: profile.credit_balance - cost }).eq('id', user.id);
    await supabase.from('credit_transactions').insert({
      user_id: user.id, amount: -cost, type: 'ggd_publish',
      description: `Published booking to GGD ad network`,
    });

    // Push to GGD
    const ggdRes = await fetch('https://qpkikianewdbqusrljdq.supabase.co/functions/v1/ad-network-api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': keySetting.value },
      body: JSON.stringify({
        title: booking.ad_content?.split('\n')[0]?.slice(0, 80) || 'Promotion',
        description: booking.ad_content || '',
        target_url: target_url || '',
        image_url: booking.ad_image_url,
        duration_days,
      }),
    });
    const ggdData = await ggdRes.json();

    await supabase
      .from('bookings')
      .update({ ggd_published: true, ggd_ad_id: ggdData.ad?.id || ggdData.id || null })
      .eq('id', booking_id);

    return new Response(JSON.stringify({ success: true, ggd: ggdData }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('publish-booking-to-ggd error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
