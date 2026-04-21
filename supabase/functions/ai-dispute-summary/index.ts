// Uses Lovable AI Gateway to summarize a dispute and notify all admins.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const { booking_id, dispute_reason } = await req.json();
    if (!booking_id) throw new Error('booking_id required');

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Gather context
    const { data: booking } = await supabase
      .from('bookings')
      .select('*, promoter_groups(group_name, niche, group_link), promoter_profiles(brand_name, whatsapp_contact, user_id)')
      .eq('id', booking_id)
      .single();
    if (!booking) throw new Error('Booking not found');

    const { data: business } = await supabase
      .from('profiles')
      .select('username, full_name, business_name')
      .eq('id', booking.business_id)
      .maybeSingle();

    const { data: promoterUser } = await supabase
      .from('profiles')
      .select('username, full_name')
      .eq('id', booking.promoter_profiles?.user_id)
      .maybeSingle();

    const prompt = `A dispute has been raised on a WhatsApp promotion booking. Summarize the situation in 4-5 short sentences for an admin reviewer. Include who is involved, what was promised, what may have gone wrong, and a suggested next step.

Booking ID: ${booking_id}
Business: ${business?.business_name || business?.full_name || business?.username || 'Unknown'}
Promoter: ${booking.promoter_profiles?.brand_name || promoterUser?.username || 'Unknown'}
Group: ${booking.promoter_groups?.group_name || 'N/A'} (${booking.promoter_groups?.niche || 'N/A'})
Group link provided: ${booking.promoter_groups?.group_link || 'NONE'}
Amount: ₦${Number(booking.amount).toLocaleString()}
Payment method: ${booking.payment_method}
Booking status: ${booking.status}
Posted proof link: ${booking.posted_proof_link || 'NOT PROVIDED'}
Ad content: ${booking.ad_content?.slice(0, 400) || 'N/A'}
Dispute reason from business: ${dispute_reason || 'Not provided'}`;

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: 'You are a calm, neutral support agent helping platform admins triage disputes. Be concise and actionable.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (aiRes.status === 429) throw new Error('AI rate limit. Try again later.');
    if (aiRes.status === 402) throw new Error('AI credits exhausted. Top up Lovable AI workspace.');
    if (!aiRes.ok) throw new Error(`AI gateway error ${aiRes.status}`);

    const aiData = await aiRes.json();
    const summary = aiData.choices?.[0]?.message?.content || 'AI summary unavailable.';

    // Notify all admins
    const { data: admins } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
    if (admins && admins.length > 0) {
      const inserts = admins.map((a: any) => ({
        user_id: a.user_id,
        title: '⚠️ Dispute requires review',
        message: summary,
        type: 'system',
        link: '/admin',
      }));
      await supabase.from('notifications').insert(inserts);
    }

    return new Response(JSON.stringify({ success: true, summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('ai-dispute-summary error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
