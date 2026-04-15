/**
 * NETLIFY FUNCTION: send-email
 * POST /.netlify/functions/send-email
 *
 * Unified email sender — handles all email types:
 * - welcome: khi user nhập email lần đầu
 * - admin_payment_notification: khi user bấm "đã chuyển khoản"
 * - user_payment_confirmed: sau khi admin xác nhận
 *
 * Body: { type, to, subject, data }
 */

const { Resend } = require('resend');

const TEMPLATES = {

  // Email 1: Chào mừng sau khi nhập email
  welcome: ({ name, tier_name, report_url }) => ({
    subject: 'AHAYTA — Báo cáo chẩn đoán của bạn đã sẵn sàng',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#0e1218;">
        <div style="background:#0e1218;padding:24px;text-align:center;">
          <span style="font-family:'Georgia',serif;font-size:28px;font-weight:bold;color:#fff;">
            AHA<span style="color:#c8922a">YTA</span>
          </span>
        </div>
        <div style="padding:40px 32px;">
          <p style="font-size:18px;">Xin chào <strong>${name || 'bạn'}</strong>,</p>
          <p style="font-size:16px;line-height:1.7;color:#333;">
            Cảm ơn bạn đã bắt đầu quá trình đánh giá doanh nghiệp trên AHAYTA.
          </p>
          <p style="font-size:16px;line-height:1.7;color:#333;">
            Báo cáo <strong>${tier_name}</strong> của bạn đang được mở trên hệ thống ngay lúc này.
            Bạn có thể quay lại xem lại bất cứ lúc nào.
          </p>
          <p style="font-size:16px;line-height:1.7;color:#333;">
            Các phân tích sâu hơn và hướng hành động sẽ tiếp tục được mở ra theo tiến trình của bạn.
          </p>
          <div style="margin:32px 0;text-align:center;">
            <a href="${report_url}"
               style="display:inline-block;padding:16px 32px;background:#c8922a;color:#0e1218;font-size:18px;font-weight:bold;text-decoration:none;border-radius:4px;">
              Xem báo cáo của tôi →
            </a>
          </div>
          <hr style="border:none;border-top:1px solid #eee;margin:32px 0;">
          <p style="color:#999;font-size:13px;line-height:1.6;">
            Đây là email tự động từ hệ thống AHAYTA.<br>
            Nếu có câu hỏi, liên hệ: support@ahayta.com
          </p>
        </div>
      </div>`,
  }),

  // Email 2: Xác nhận đã thanh toán (gửi cho user)
  user_payment_confirmed: ({ name, tier, tier_name, report_url }) => ({
    subject: `AHAYTA — Báo cáo Tầng ${tier} đã được mở khóa`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#0e1218;">
        <div style="background:#0e1218;padding:24px;text-align:center;">
          <span style="font-family:'Georgia',serif;font-size:28px;font-weight:bold;color:#fff;">
            AHA<span style="color:#c8922a">YTA</span>
          </span>
        </div>
        <div style="padding:40px 32px;">
          <div style="background:#e8f4ee;border-left:4px solid #27594a;padding:16px 20px;margin-bottom:24px;">
            <strong style="color:#27594a;font-size:18px;">✅ Thanh toán đã được xác nhận thành công</strong>
          </div>
          <p style="font-size:18px;">Xin chào <strong>${name || 'bạn'}</strong>,</p>
          <p style="font-size:16px;line-height:1.7;color:#333;">
            Thanh toán cho <strong>${tier_name}</strong> của bạn đã được xác nhận.
            Toàn bộ báo cáo đã được mở khóa — đọc ngay để bắt đầu triển khai.
          </p>
          <div style="margin:32px 0;text-align:center;">
            <a href="${report_url}"
               style="display:inline-block;padding:16px 32px;background:#27594a;color:#fff;font-size:18px;font-weight:bold;text-decoration:none;border-radius:4px;">
              Xem báo cáo đầy đủ →
            </a>
          </div>
          <hr style="border:none;border-top:1px solid #eee;margin:32px 0;">
          <p style="color:#999;font-size:13px;">
            Nếu bạn có câu hỏi, liên hệ: support@ahayta.com
          </p>
        </div>
      </div>`,
  }),

};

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
    const { type, to, subject, data } = JSON.parse(event.body || '{}');

    if (!to || !type) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing type or to' }) };
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const template = TEMPLATES[type];

    if (!template) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: `Unknown email type: ${type}` }) };
    }

    const { subject: tplSubject, html } = template(data || {});

    const { data: sent, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'AHAYTA <noreply@ahayta.com>',
      to,
      subject: subject || tplSubject,
      html,
    });

    if (error) throw error;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, email_id: sent?.id }),
    };

  } catch (err) {
    console.error('[send-email]', err);
    // Return 200 even on email failure — don't break user flow
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: false, error: err.message }),
    };
  }
};
