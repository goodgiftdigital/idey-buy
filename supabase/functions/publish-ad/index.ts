const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  try {
    const { action, ad_id } = await req.json()

    if (action === 'publish') {
      // Get the ad
      const supabase = createClient(supabaseUrl, serviceRoleKey)
      const { data: ad, error: adError } = await supabase
        .from('platform_ads')
        .select('*')
        .eq('id', ad_id)
        .single()

      if (adError || !ad) {
        return new Response(JSON.stringify({ error: 'Ad not found' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      // Get admin's GGD API key
      const { data: apiKeySetting } = await supabase
        .from('admin_settings')
        .select('value')
        .eq('key', 'ggd_api_key')
        .maybeSingle()

      if (!apiKeySetting?.value) {
        return new Response(JSON.stringify({ error: 'GGD API key not configured' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      const ggdApiKey = apiKeySetting.value
      const ggdUrl = 'https://qpkikianewdbqusrljdq.supabase.co/functions/v1/ad-network-api'

      // Publish to GGD
      const ggdRes = await fetch(ggdUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': ggdApiKey },
        body: JSON.stringify({
          title: ad.title,
          description: ad.description,
          target_url: ad.target_url,
          image_url: ad.image_url,
          duration_days: ad.duration_days,
        }),
      })

      const ggdData = await ggdRes.json()

      // Calculate expiry
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + ad.duration_days)

      // Update ad status
      await supabase
        .from('platform_ads')
        .update({
          status: 'active',
          ggd_ad_id: ggdData.ad?.id || ggdData.id || null,
          published_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
        })
        .eq('id', ad_id)

      return new Response(JSON.stringify({ success: true, ggd: ggdData }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
