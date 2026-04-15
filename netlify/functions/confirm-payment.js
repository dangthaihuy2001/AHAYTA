/**
 * NETLIFY FUNCTION: confirm-payment
 * GET  /.netlify/functions/confirm-payment?id=XXX&token=YYY  (admin clicks email link)
 * POST /.netlify/functions/confirm-payment  (admin dashboard button)
 *
 * 1. Verify secure token
 * 2. Update payment status → paid
 * 3. Send confirmation email to user
 * 4. Log event
 */

const { createClient } = require('@supabase/supabase-js');
const { Resend } = require('resend');

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  try {
    let paymentId, token;

    if (event.httpMethod === 'GET') {
      // Admin clicking email link
      paymentId = event.queryStringParameters?.id;
      token = event.queryStringParameters?.token;
    } else if (event.httpMethod === 'POST') {
      // Admin dashboard confirm button
      const body = JSON.parse(event.body || '{}');
      paymentId = body.payment_id;
      token = body.admin_key === process.env.ADMIN_SECRET ? 'dashboard' : null;
    }

    if (!paymentId) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing payment_id' }) };
    }

    // Verify token (for email link)
    if (token && token !== 'dashboard') {
      const decoded = Buffer.from(decodeURIComponent(token), 'base64').toString();
      const [id, ts, secret] = decoded.split(':');
      if (id !== paymentId || secret !== process.env.ADMIN_SECRET) {
        return { statusCode: 403, headers, body: JSON.stringify({ error: 'Invalid token' }) };
      }
      // Token valid only for 24 hours
      if (Date.now() - parseInt(ts) > 86400000) {
        return { statusCode: 403, headers, body: JSON.stringify({ error: 'Token expired' }) };
      }
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    );

    // 1. Get payment record
    const { data: payment, error: fetchErr } = await supabase
      .from('payments')
      .select('*, users(name, email)')
      .eq('id', paymentId)
      .single();

    if (fetchErr || !payment) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Payment not found' }) };
    }

    if (payment.status === 'paid') {
      return { statusCode: 200, headers, body: JSON.stringify({ success: true, already_confirmed: true }) };
    }

    // 2. Update status → paid
    const now = new Date().toISOString();
    const { error: updateErr } = await supabase
      .from('payments')
      .update({ status: 'paid', admin_confirmed_at: now })
      .eq('id', paymentId);

    if (updateErr) throw updateErr;

    // 3. Send confirmation email to user
    const userName = payment.users?.name || 'bạn';
    const userEmail = payment.users?.email;
    const tierName = { 1: 'Khám Sức Khỏe Nhanh', 2: 'Chẩn Đoán Chuyên Sâu', 3: 'Audit Chiến Lược Toàn Diện' }[payment.tier] || `Tầng ${payment.tier}`;

    if (userEmail) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: process.env.EMAIL_FROM || 'AHAYTA <noreply@ahayta.com>',
        to: userEmail,
        subject: `[AHAYTA] Thanh toán của bạn đã được xác nhận — ${tierName}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
            <h2 style="color:#27594a;">✅ Thanh toán xác nhận thành công</h2>
            <p>Xin chào <strong>${userName}</strong>,</p>
            <p>Thanh toán của bạn cho <strong>${tierName}</strong> đã được xác nhận thành công.</p>
            <p>Báo cáo của bạn đã được mở khóa đầy đủ — quay lại trang web để đọc ngay:</p>
            <div style="margin:32px 0;text-align:center;">
              <a href="${process.env.SITE_URL}"
                 style="display:inline-block;padding:16px 32px;background:#c8922a;color:#0e1218;font-size:18px;font-weight:bold;text-decoration:none;border-radius:4px;">
                Xem báo cáo đầy đủ →
              </a>
            </div>
            <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
            <p style="color:#999;font-size:13px;">
              Nếu bạn có câu hỏi, liên hệ: ${process.env.SUPPORT_EMAIL || 'support@ahayta.com'}
            </p>
          </div>`,
      });
    }

    // 4. Log event
    await supabase.from('events').insert({
      type: 'payment_confirmed',
      user_id: payment.user_id,
      metadata: { tier: payment.tier, amount: payment.amount, payment_id: paymentId },
      created_at: now,
    });

    // 5. If admin clicked email link → redirect to success page
    if (event.httpMethod === 'GET') {
      return {
        statusCode: 302,
        headers: { Location: `${process.env.SITE_URL}/?payment_confirmed=1` },
        body: '',
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, user_email: userEmail }),
    };

  } catch (err) {
    console.error('[confirm-payment]', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
