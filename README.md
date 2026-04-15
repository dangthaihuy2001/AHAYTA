# AHAYTA — Hệ thống chẩn đoán doanh nghiệp SME

Phễu bán hàng 3 tầng — chẩn đoán, báo cáo AI, thanh toán MB Bank, email automation, affiliate.

---

## Cấu trúc thư mục

```
ahayta/
├── index.html                        # Frontend chính
├── config.js                         # ⭐ Config trung tâm — sửa ở đây
├── netlify.toml                      # Cấu hình Netlify
├── supabase-schema.sql               # Database schema
├── README.md
├── css/style.css                     # Toàn bộ CSS
├── js/
│   ├── app.js                        # Logic ứng dụng
│   └── questions.js                  # Bộ câu hỏi T1/T2/T3
├── assets/
│   └── qr-payment.png               # ← Đặt ảnh QR vào đây
└── netlify/functions/
    ├── package.json
    ├── save-user.js
    ├── create-payment.js
    ├── confirm-payment.js
    └── send-email.js
```

---

## DEMO MODE — Chạy ngay, không cần backend

**Mục đích:** Test toàn bộ flow từ đầu đến cuối mà không cần Supabase, email, Netlify Functions hay server nào.

### Bước 1 — Mở file trực tiếp

```
Mở thư mục ahayta/ → double-click vào index.html
```

Hoặc dùng VS Code Live Server:
```
Cài Live Server extension trong VS Code
→ Click chuột phải index.html → Open with Live Server
```

**Không cần npm, không cần server, không cần cài gì thêm.**

### Bước 2 — Đây là default — không cần sửa gì

Mở `config.js`, kiểm tra:
```js
DEMO_MODE: true,       // ← mặc định là true
payment_mode: 'test',  // ← mặc định là 'test'
```

### Những gì hoạt động trong DEMO MODE

| Tính năng | DEMO MODE |
|-----------|-----------|
| Quiz T1/T2/T3 đầy đủ | ✅ |
| Báo cáo AI (fallback) | ✅ |
| Email capture (nhập tên + email) | ✅ lưu localStorage |
| Paywall MB Bank hiển thị | ✅ |
| Bấm "Tôi đã chuyển khoản" | ✅ mở báo cáo ngay |
| Bấm "Test mode — Bỏ qua" | ✅ bypass hoàn toàn |
| Admin dashboard (Ctrl+Shift+A) | ✅ mock data |
| Admin xác nhận thanh toán | ✅ unlock ngay |
| Affiliate link + copy | ✅ |
| Save/restore progress | ✅ localStorage |
| Gửi email thật | ❌ mock — log console |
| Lưu Supabase | ❌ mock — log console |

### Nhận biết DEMO MODE

Banner xanh navy xuất hiện ở góc dưới màn hình:
```
🧪 DEMO MODE — Toàn bộ backend được mock.
```

Mọi hoạt động backend log ra console với prefix `[AHAYTA DEMO]`.

---

## PRODUCTION MODE — Deploy thật

### Những gì cần chuẩn bị TRƯỚC khi deploy

1. **Tài khoản Supabase** (database miễn phí)
   - [supabase.com](https://supabase.com) → tạo project
   - Chạy `supabase-schema.sql` trong SQL Editor
   - Lấy: Project URL + service_role key

2. **Tài khoản Resend** (email, miễn phí 3000/tháng)
   - [resend.com](https://resend.com) → tạo account → lấy API key

3. **Ảnh QR thanh toán**
   - Tạo từ VietQR hoặc app ngân hàng
   - Đặt vào `assets/qr-payment.png`

### Bước 1 — Sửa config.js

```js
DEMO_MODE: false,              // ← ĐỔI SANG false
payment_mode: 'production',   // ← ĐỔI SANG 'production'

domain: 'https://ahayta.com',

bank: {
  number: '1234567890',        // ← Số TK MB Bank thật
  owner: 'NGUYEN VAN A',       // ← Tên chủ TK (IN HOA)
},

email: {
  admin_email: 'ban@ahayta.com', // ← Email nhận thông báo
},
```

### Bước 2 — Chạy Supabase schema

Supabase → SQL Editor → copy `supabase-schema.sql` → Run

### Bước 3 — Deploy lên Netlify

Kéo thả **toàn bộ thư mục** `ahayta/` vào [netlify.com](https://netlify.com)

### Bước 4 — Thêm Environment Variables

Netlify → Site configuration → Environment variables:

| Biến | Lấy từ đâu |
|------|-----------|
| `SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `SUPABASE_SERVICE_KEY` | Supabase → Settings → API → service_role key |
| `RESEND_API_KEY` | resend.com → API Keys |
| `ADMIN_EMAIL` | Email bạn muốn nhận thông báo |
| `EMAIL_FROM` | `AHAYTA <noreply@ahayta.com>` |
| `ADMIN_SECRET` | Chuỗi random bất kỳ, dài 60+ ký tự |
| `SITE_URL` | `https://ahayta.com` |
| `SUPPORT_EMAIL` | `support@ahayta.com` |

Sau khi thêm → Trigger deploy lại.

### Bước 5 — Gắn domain ahayta.com

1. Netlify → Domain management → Add custom domain → `ahayta.com`
2. Đổi Nameserver tại nhà đăng ký domain sang Nameserver của Netlify
3. Chờ 1–24 giờ → HTTPS tự bật

### Bước 6 — Kiểm tra

- [ ] `https://ahayta.com` load đúng, không có banner DEMO
- [ ] Quiz → nhập email → báo cáo mở ngay
- [ ] Paywall hiện đúng số TK
- [ ] Bấm "Tôi đã chuyển khoản" → bạn nhận email có nút XÁC NHẬN
- [ ] Bấm xác nhận → user nhận email → báo cáo mở

---

## Chuyển đổi nhanh Demo ↔ Production

```js
// config.js — DEMO (mở file thẳng, không cần backend)
DEMO_MODE: true,
payment_mode: 'test',

// config.js — PRODUCTION (cần Netlify + Supabase + Resend)
DEMO_MODE: false,
payment_mode: 'production',
```

---

## Cách đổi giá

```js
prices: {
  tier2: 499000,
  tier3: 7500000,
  tier3_upgrade: 7001000,
},
```

## Cách đổi text / CTA

```js
text: {
  hero_headline: '...',
  cta_tier2: '...',
  cta_tier3: '...',
},
```

## Cách thêm câu hỏi

Mở `js/questions.js`, thêm vào mảng `qs` của tier muốn sửa:
```js
{ id: 't1_ten', t: 'choice', q: 'Câu hỏi?', h: 'Gợi ý...', opts: ['A', 'B'] }
```

---

## Stack kỹ thuật

| Layer | Công nghệ |
|-------|-----------|
| Frontend | HTML + CSS + Vanilla JS |
| Backend | Netlify Functions (Node.js) |
| Database | Supabase (PostgreSQL) |
| Email | Resend |
| Hosting | Netlify |
| AI | Claude API / Fallback tự động |
| Payments | MB Bank + xác nhận thủ công/tự động |
