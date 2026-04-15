-- ═══════════════════════════════════════════════════════
-- AHAYTA — SUPABASE DATABASE SCHEMA
-- ═══════════════════════════════════════════════════════
-- Chạy toàn bộ file này trong Supabase SQL Editor
-- Dashboard → SQL Editor → New query → Paste → Run
-- ═══════════════════════════════════════════════════════

-- ── ENABLE UUID EXTENSION ──────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ═══════════════════════════════════════════
-- TABLE: users
-- Lưu thông tin khách hàng
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT,
  email       TEXT UNIQUE NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index để tìm nhanh theo email
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);


-- ═══════════════════════════════════════════
-- TABLE: payments
-- Lưu mọi giao dịch thanh toán
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS payments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID REFERENCES users(id) ON DELETE SET NULL,
  tier                  INTEGER NOT NULL CHECK (tier IN (2, 3)),
  amount                INTEGER NOT NULL,          -- Số tiền VND
  status                TEXT NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'test_verified')),
  session_id            TEXT,                      -- Nội dung chuyển khoản (ref code)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_marked_paid_at   TIMESTAMPTZ,               -- Khi user bấm "Tôi đã chuyển khoản"
  admin_confirmed_at    TIMESTAMPTZ                -- Khi admin xác nhận
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payments_user_id  ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status   ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_tier     ON payments(tier);


-- ═══════════════════════════════════════════
-- TABLE: events
-- Tracking mọi hành vi của user (funnel analytics)
-- ═══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS events (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type        TEXT NOT NULL,    -- 'email_captured' | 'start_quiz' | 'complete_tier1' | 'payment_pending' | 'payment_confirmed' | 'report_unlocked' | ...
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  metadata    JSONB,            -- { tier, amount, ref, source, ... }
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_events_type       ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_user_id    ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at DESC);


-- ═══════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- Bảo vệ data — chỉ server (service_key) mới có thể write
-- ═══════════════════════════════════════════

-- Enable RLS on all tables
ALTER TABLE users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE events   ENABLE ROW LEVEL SECURITY;

-- Policy: anon key can NOT read/write anything
-- Only service_role key (used in Netlify Functions) can access
-- This is the default when RLS is enabled with no permissive policies

-- If you want to allow reading own data later (e.g., user dashboard via Supabase client):
-- CREATE POLICY "Users can read own data" ON users
--   FOR SELECT USING (auth.uid()::text = id::text);


-- ═══════════════════════════════════════════
-- VIEWS (for admin dashboard queries)
-- ═══════════════════════════════════════════

-- Daily revenue view
CREATE OR REPLACE VIEW daily_revenue AS
SELECT
  DATE(admin_confirmed_at) AS date,
  SUM(amount)              AS revenue,
  COUNT(*)                 AS payment_count,
  tier
FROM payments
WHERE status = 'paid'
GROUP BY DATE(admin_confirmed_at), tier
ORDER BY date DESC;

-- Funnel conversion view
CREATE OR REPLACE VIEW funnel_stats AS
SELECT
  (SELECT COUNT(*) FROM users)                                          AS total_users,
  (SELECT COUNT(DISTINCT user_id) FROM events WHERE type = 'complete_tier1') AS completed_tier1,
  (SELECT COUNT(*) FROM payments WHERE tier = 2 AND status = 'paid')   AS paid_tier2,
  (SELECT COUNT(*) FROM payments WHERE tier = 3 AND status = 'paid')   AS paid_tier3,
  (SELECT COUNT(*) FROM payments WHERE status = 'pending')             AS pending_payments,
  (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'paid'
   AND admin_confirmed_at >= DATE_TRUNC('month', NOW()))               AS revenue_this_month;

-- Pending payments with user info (for admin dashboard)
CREATE OR REPLACE VIEW pending_payments_view AS
SELECT
  p.id,
  p.tier,
  p.amount,
  p.status,
  p.session_id,
  p.created_at,
  p.user_marked_paid_at,
  u.name  AS user_name,
  u.email AS user_email
FROM payments p
LEFT JOIN users u ON p.user_id = u.id
WHERE p.status = 'pending'
ORDER BY p.user_marked_paid_at DESC NULLS LAST;


-- ═══════════════════════════════════════════
-- SAMPLE DATA (optional — for testing)
-- Uncomment to insert test data
-- ═══════════════════════════════════════════

/*
INSERT INTO users (name, email) VALUES
  ('Anh A', 'a@company.vn'),
  ('Chị B', 'b@xyz.com');

INSERT INTO payments (user_id, tier, amount, status, session_id, user_marked_paid_at) VALUES
  ((SELECT id FROM users WHERE email = 'a@company.vn'), 2, 499000, 'pending', 'AHAYTA T2 ACOMP', NOW()),
  ((SELECT id FROM users WHERE email = 'b@xyz.com'),    3, 7001000, 'paid',   'AHAYTA T3 BXYZ', NOW() - INTERVAL '1 hour');
*/
