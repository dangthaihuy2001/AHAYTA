/**
 * NETLIFY FUNCTION: create-payment
 * POST /.netlify/functions/create-payment
 *
 * Khi user bấm "Tôi đã chuyển khoản":
 * 1. Tạo payment record trong Supabase (status: pending)
 * 2. Gửi email thông báo cho admin (có nút xác nhận)
 *
 * Body: { user_id, user_name, user_email, tier, ref, amount, session_id }
 */

const { createClient } = require('@supabase/supabase-js');
const { Resend } = require('resend');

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
    const { user_id, user_name, user_email, tier, ref, amount, session_id } = JSON.parse(event.body || '{}');

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    );

    // 1. Create payment record
    const now = new Date().toISOString();
    const { data: payment, error: payErr } = await supabase
      .from('payments')
      .insert({
        user_id,
        tier,
        amount,
        status: 'pending',
        session_id: ref,
        created_at: now,
        user_marked_paid_at: now,
      })
      .select()
      .single();

    if (payErr) throw payErr;

    // 2. Generate secure confirm token
    const confirmToken = Buffer.from(`${payment.id}:${Date.now()}:${process.env.ADMIN_SECRET}`).toString('base64');
    const confirmUrl = `${process.env.SITE_URL}/.netlify/functions/confirm-payment?id=${payment.id}&token=${encodeURIComponent(confirmToken)}`;

    // 3. Send admin notification email
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.EMAIL_FROM || 'AHAYTA <noreply@ahayta.com>',
      to: process.env.ADMIN_EMAIL,
      subject: `[AHAYTA] Thanh toán mới — Tầng ${tier} — ${amount.toLocaleString('vi-VN')}đ`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#c8922a;">💰 Có thanh toán mới cần xác nhận</h2>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Khách hàng</td><td style="padding:8px;border:1px solid #ddd;">${user_name || 'Chưa có tên'}</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #ddd;">${user_email || 'Không có'}</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Tầng</td><td style="padding:8px;border:1px solid #ddd;">Tầng ${tier}</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Số tiền</td><td style="padding:8px;border:1px solid #ddd;color:#c8922a;font-size:18px;font-weight:bold;">${amount.toLocaleString('vi-VN')}đ</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Nội dung CK</td><td style="padding:8px;border:1px solid #ddd;font-family:monospace;">${ref}</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Payment ID</td><td style="padding:8px;border:1px solid #ddd;font-family:monospace;">${payment.id}</td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Thời gian</td><td style="padding:8px;border:1px solid #ddd;">${new Date(now).toLocaleString('vi-VN')}</td></tr>
          </table>
          <div style="margin:32px 0;text-align:center;">
            <a href="${confirmUrl}"
               style="display:inline-block;padding:16px 32px;background:#27594a;color:#fff;font-size:18px;font-weight:bold;text-decoration:none;border-radius:4px;">
              ✅ XÁC NHẬN ĐÃ THANH TOÁN
            </a>
          </div>
          <p style="color:#999;font-size:13px;">
            Link xác nhận này chỉ dùng được 1 lần và bảo mật bằng token.<br>
            Sau khi xác nhận, hệ thống tự động mở báo cáo và gửi email cho khách.
          </p>
        </div>`,
    });

    // 4. Log event
    await supabase.from('events').insert({
      type: 'payment_pending',
      user_id,
      metadata: { tier, amount, ref, payment_id: payment.id },
      created_at: now,
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, payment_id: payment.id }),
    };

  } catch (err) {
    console.error('[create-payment]', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
