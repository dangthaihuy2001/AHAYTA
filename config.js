/**
 * AHAYTA — CONFIG TRUNG TÂM
 * Đổi DEMO_MODE: false trước khi deploy thật.
 */

window.CONFIG = {

  // true = chạy không cần backend | false = production
  DEMO_MODE: true,

  domain: 'https://ahayta.com',
  brand_name: 'AHAYTA',
  support_email: 'support@ahayta.com',

  // 'test' = bấm "Đã CK" → mở ngay | 'production' = chờ admin
  payment_mode: 'test',

  prices: {
    tier1: 0,
    tier2: 499000,
    tier3: 7500000,
    tier3_upgrade: 7001000,
  },

  bank: {
    name: 'MB Bank',
    number: '0916686893',
    owner: 'THAI THUONG HOANG HUYNH',
    qr_image: 'embedded',
  },

  supabase: {
    url: 'https://YOUR_PROJECT.supabase.co',
    anon_key: 'YOUR_SUPABASE_ANON_KEY',
    service_key: 'YOUR_SUPABASE_SERVICE_KEY',
  },

  email: {
    provider: 'resend',
    api_key: 'YOUR_RESEND_API_KEY',
    from: 'AHAYTA <noreply@ahayta.com>',
    admin_email: 'admin@ahayta.com',
    send_endpoint: '/.netlify/functions/send-email',
  },

  api: {
    save_user:       '/.netlify/functions/save-user',
    create_payment:  '/.netlify/functions/create-payment',
    confirm_payment: '/.netlify/functions/confirm-payment',
    check_payment:   '/.netlify/functions/check-payment',
    salekit_webhook: 'https://app.salekit.io/webhook/YOUR_ID',
  },

  salekit: {
    enabled: false,
    api_key: 'YOUR_SALEKIT_API_KEY',
    list_id: 'YOUR_SALEKIT_LIST_ID',
    endpoint: 'https://api.salekit.io/v1/contacts',
  },

  // ─── GOOGLE SHEET LEAD CAPTURE ───────────────────────────
  // Tạo Apps Script webhook:
  // 1. mở script.google.com → New project
  // 2. Paste code từ README-google-sheet.md
  // 3. Deploy → Web app → Anyone can access → Copy URL
  // 4. Dán URL vào đây
  google_sheet: {
    enabled: false,                    // ← đổi true sau khi có webhook URL
    webhook_url: 'YOUR_GOOGLE_APPS_SCRIPT_URL', // ← dán URL vào đây
  },

  tracking: {
    ga_id: 'G-XXXXXXXXXX',
    pixel_id: '',
    mixpanel_token: '',
  },

  text: {
    hero_headline: 'Doanh Nghiệp Bạn Đang Mất Tiền Ở Đâu?',
    hero_sub: 'Không phải form khảo sát. Đây là hệ thống chẩn đoán thực chiến — chỉ ra đúng chỗ đang chảy máu, đưa ra việc làm ngay để cầm lại.',
    cta_start: 'Tìm Điểm Nghẽn Miễn Phí →',
    cta_tier2: 'Cầm Tay Chỉ Việc – Xem Ngay →',
    cta_tier3: 'Audit Toàn Diện – Làm Là Ra Kết Quả →',
    tier1_name: 'Chẩn Đoán Nhanh – Miễn Phí',
    tier2_name: 'Cầm Tay Chỉ Việc – Làm Là Ra Kết Quả',
    tier3_name: 'Kiểm Toán Toàn Diện 7 Mảng',
  },

  affiliate: {
    commission_tier2: 0.80,
    commission_tier3: 0.40,
  },

};

// Node.js support (Netlify Functions)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = window.CONFIG;
}

window.__AHAYTA_CONFIG_LOADED__ = true;
console.log('[AHAYTA] config.js OK — DEMO_MODE:', window.CONFIG.DEMO_MODE);
