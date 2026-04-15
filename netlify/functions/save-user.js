/**
 * NETLIFY FUNCTION: save-user
 * POST /.netlify/functions/save-user
 *
 * Lưu user vào Supabase khi submit email
 * Body: { name, email, tier }
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  try {
    const { name, email, tier } = JSON.parse(event.body || '{}');

    if (!email) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Email required' }) };
    }

    // Connect to Supabase
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY // Use service key server-side
    );

    // Upsert user (update if email exists)
    const { data, error } = await supabase
      .from('users')
      .upsert({ name, email, created_at: new Date().toISOString() }, { onConflict: 'email' })
      .select()
      .single();

    if (error) throw error;

    // Also log the event
    await supabase.from('events').insert({
      type: 'email_captured',
      user_id: data.id,
      metadata: { tier, source: 'ahayta.com' },
      created_at: new Date().toISOString(),
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, user_id: data.id }),
    };

  } catch (err) {
    console.error('[save-user]', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
