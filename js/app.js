/**
 * AHAYTA — MAIN APPLICATION
 * ─────────────────────────────────────────────
 * Tất cả logic frontend:
 *   - Auth (Google OAuth / Guest)
 *   - Quiz Engine (3 tiers, save/restore)
 *   - Report Engine (gating, paywall, unlock)
 *   - Payment flow (MB Bank, test/production)
 *   - Email capture
 *   - Dashboard
 *   - Affiliate
 *   - Admin panel
 *   - Tracking
 * ─────────────────────────────────────────────
 */

// Strict mode removed: bare CONFIG/window.TIERS must be accessible globally

// ═══════════════════════════════════════════════
// i18n — Multi-language support
// ═══════════════════════════════════════════════

const I18N = {
  vi: {
    loading: 'AHAYTA đang phân tích...',
    next: 'Tiếp theo →',
    back: '← Quay lại',
    analyze: '🔍 Phân tích ngay',
    save: '💾 Lưu',
    saved: '✅ Đã lưu',
  },
  en: {
    loading: 'AHAYTA is analyzing...',
    next: 'Next →',
    back: '← Back',
    analyze: '🔍 Analyze now',
    save: '💾 Save',
    saved: '✅ Saved',
  }
};

let LANG = 'vi';

function setLang(l) {
  LANG = l;
  document.querySelectorAll('.lang-btn').forEach(b =>
    b.classList.toggle('active', b.textContent === l.toUpperCase())
  );
}


// ═══════════════════════════════════════════════
// STATE — Application state (localStorage-backed)
// ═══════════════════════════════════════════════

const STATE = {
  user: null,           // { id, name, email, avatar }
  currentTier: 0,       // Active quiz tier (1/2/3)
  currentQ: 0,          // Current question index
  answers: {},          // { questionId: value }
  completedTiers: [],   // Tiers with completed quizzes
  paidTiers: [],        // Tiers with confirmed payment
  surveys: [],          // Array of { tier, answers, aiText, score, date }
  reportData: null,     // Current report { tier, aiText, answers, date }
  actions: [],          // Checklist items from T3 report
  affCode: '',          // Affiliate code
  affStats: { clicks: 0, referrals: 0, earned: 0 },
  notifications: [],
  readingPct: 0,
  emailCaptured: false,
  latestScores: null,
  pendingPayments: [],  // { tier, ref, amount, status, ts }
};

const STORAGE_KEY = 'ahayta_v3';

function saveToStorage() {
  const d = {
    answers: STATE.answers,
    currentTier: STATE.currentTier,
    savedTier: STATE.savedTier,
    currentQ: STATE.currentQ,
    completedTiers: STATE.completedTiers,
    paidTiers: STATE.paidTiers,
    surveys: STATE.surveys,
    actions: STATE.actions,
    reportData: STATE.reportData,
    emailCaptured: STATE.emailCaptured,
    pendingPayments: STATE.pendingPayments,
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch(e) {}
}

function loadFromStorage() {
  try {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    Object.assign(STATE, d);
    if (!STATE.savedTier) STATE.savedTier = null; // init sentinel
    if (STATE.surveys.length > 0) updateDashboard();
  } catch(e) {}
}

function saveProgress() {
  STATE.savedTier = STATE.currentTier; // Track which tier is saved
  saveToStorage();
  const btn = document.querySelector('.qtb-save');
  if (btn) {
    btn.textContent = I18N[LANG].saved;
    setTimeout(() => btn.textContent = I18N[LANG].save, 2000);
  }
}


// ═══════════════════════════════════════════════
// TRACKING — Analytics events
// Never renders to DOM, only console in test mode
// ═══════════════════════════════════════════════

function track(event, props = {}) {
  // Only log to console in test mode — production is silent
  if (window.CONFIG.payment_mode === 'test') {
    console.log('%c[AHAYTA]', 'color:#c8922a;font-weight:bold', event, props);
  }
  // BACKEND HOOK: Google Analytics
  // if (typeof gtag !== 'undefined') gtag('event', event, props);

  // BACKEND HOOK: Meta Pixel
  // if (typeof fbq !== 'undefined') fbq('track', event, props);

  // Send to CRM for key conversion events
  if (['email_captured', 'complete_tier1', 'buy_tier2', 'buy_tier3', 'payment_pending'].includes(event)) {
    sendToCRM({ ...props, event, tier: STATE.currentTier, user_email: STATE.user?.email });
  }
}


// ═══════════════════════════════════════════════
// SALEKIT EMAIL MARKETING INTEGRATION
// ── Hook: called after email captured ──────────
// ── Config: see window.CONFIG.salekit in config.js ────
// ── To enable: set window.CONFIG.salekit.enabled=true
//    and fill SALEKIT_API_KEY + SALEKIT_LIST_ID ─
// ═══════════════════════════════════════════════

/**
 * subscribeToSalekit — Adds contact to Salekit list with tags
 *
 * @param {string} email
 * @param {string} name
 * @param {string[]} tags - e.g. ['tier1_complete', 'lead', 'sme_owner']
 * @param {object} metadata - business data for personalization
 *
 * Called after:
 * 1. User submits email (email capture gate)
 * 2. User completes each tier quiz
 * 3. User makes payment (tag: 'paid_tier2' or 'paid_tier3')
 */
async function subscribeToSalekit(email, name, tags = [], metadata = {}) {
  const sk = window.CONFIG.salekit;
  if (!sk || !sk.enabled) {
    if (window.CONFIG.DEMO_MODE) {
      console.log('[AHAYTA DEMO] Salekit subscribe (mock):', { email, name, tags, metadata });
    }
    return; // Salekit not configured yet
  }

  try {
    // ── SALEKIT API CALL ─────────────────────────────────
    // Replace with actual Salekit API endpoint when credentials are ready
    const payload = {
      api_key: sk.api_key,
      list_id: sk.list_id,
      email,
      name,
      tags: tags.join(','),
      custom_fields: {
        tier: metadata.tier || 0,
        funnel_stage: metadata.funnel_stage || 'new',
        revenue: metadata.revenue || 0,
        industry: metadata.industry || '',
        bottleneck: metadata.bottleneck || '',
        source: 'ahayta.com',
        ...metadata,
      },
    };

    const res = await fetch(sk.endpoint || 'https://api.salekit.io/v1/contacts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sk.api_key}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(`Salekit HTTP ${res.status}`);
    console.log('[AHAYTA] Salekit subscribed:', email, tags);
  } catch(e) {
    console.warn('[AHAYTA] Salekit subscribe failed (non-blocking):', e.message);
  }
}

/**
 * buildSalekitMetadata — Extract key business data from STATE.answers for Salekit tags
 */
function buildSalekitMetadata(tier) {
  const a = STATE.answers;
  return {
    tier,
    funnel_stage: tier === 1 ? 'tier1_complete' : tier === 2 ? 'tier2_paid' : 'tier3_paid',
    revenue: parseFloat(a.t1_revenue || a.t2_fixed_cost || 0) || 0,
    profit_margin: parseFloat(a.t1_profit || 0) / Math.max(parseFloat(a.t1_revenue || 1), 1) * 100,
    industry: (a.t1_industry || '').slice(0, 50),
    bottleneck: (a.t1_bottleneck_main || a.t3_core_disease || '').slice(0, 100),
    team_size: a.t1_team_size || '',
    ops_level: a.t1_ops_level || '',
    readiness: a.t1_readiness || '',
    invest_range: a.t1_invest_range || '',
  };
}


// ═══════════════════════════════════════════════
// GOOGLE SHEET LEAD CAPTURE
// Gửi lead data về Google Sheet qua Apps Script webhook.
// Config: CONFIG.google_sheet.webhook_url
// Bật: CONFIG.google_sheet.enabled = true
//
// Tags tự động:
//   lead_tier1 / lead_tier2 / lead_tier3
//   paid_tier2 / paid_tier3
// ═══════════════════════════════════════════════

async function sendToGoogleSheet(data) {
  const gs = window.CONFIG?.google_sheet;
  if (!gs?.enabled || !gs?.webhook_url || gs.webhook_url === 'YOUR_GOOGLE_APPS_SCRIPT_URL') {
    if (window.CONFIG?.DEMO_MODE) {
      console.log('[AHAYTA DEMO] Google Sheet (mock):', data);
    }
    return; // chưa cấu hình
  }

  try {
    // Fire-and-forget — không block UI
    await fetch(gs.webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      mode: 'no-cors', // Apps Script không cần CORS header khi mode=no-cors
    });
    console.log('[AHAYTA] Google Sheet: lead sent —', data.email, data.tags);
  } catch(e) {
    console.warn('[AHAYTA] Google Sheet failed (non-blocking):', e.message);
  }
}

/**
 * buildLeadData — Build standardized lead object from STATE
 * @param {string} email
 * @param {string} name
 * @param {string[]} tags  e.g. ['lead_tier1', 'paid_tier2']
 */
function buildLeadData(email, name, tags = []) {
  const a = STATE.answers || {};
  const rev    = parseFloat(a.t1_revenue || a.t2_fixed_cost || a.t3_fin_d1 || 0) || 0;
  const profit = parseFloat(a.t1_profit  || a.t2_break_even || a.t3_fin_d2 || 0) || 0;
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;

  return {
    timestamp:  new Date().toISOString(),
    email,
    name:       name || '',
    tier:       STATE.currentTier || 1,
    tags:       tags.join(','),
    // Business data
    revenue:    rev,
    profit:     profit,
    margin:     margin,
    bottleneck: (a.t1_bottleneck_main || a.t3_core_disease || '').slice(0, 120),
    channel:    (a.t2_lead_source_main || a.t1_ad_dependence || '').slice(0, 80),
    upsell:     (a.t2_upsell_system || '').slice(0, 80),
    team_size:  a.t1_team_size || '',
    readiness:  (a.t1_readiness || a.t2_biggest_blocker || '').slice(0, 80),
    invest:     (a.t1_invest_range || a.t2_ad_spend || '').slice(0, 80),
    industry:   (a.t1_industry || '').slice(0, 80),
    source:     'ahayta.com',
  };
}

async function sendToCRM(data) {
  if (window.CONFIG.DEMO_MODE) {
    // DEMO: log only, no network call
    console.log('[AHAYTA DEMO] CRM event:', data.event, data);
    return;
  }
  // PRODUCTION: Send to Salekit webhook (fire-and-forget)
  try {
    await fetch(window.CONFIG.api.salekit_webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, source: 'ahayta.com', lang: LANG }),
      mode: 'no-cors',
    });
  } catch(e) {
    console.warn('[AHAYTA] CRM send failed (non-blocking):', e.message);
  }
}


// ═══════════════════════════════════════════════
// SCREEN NAVIGATION
// ═══════════════════════════════════════════════

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() { showScreen('s-landing'); }


// ═══════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════

function loginGoogle() {
  // BACKEND HOOK: window.location.href = '/auth/google';
  // Mock for development:
  const u = { id: 'mock-' + Date.now(), name: 'Chị A', email: 'a@company.vn', avatar: 'A' };
  setUser(u);
  track('login', { method: 'google' });
}

function loginGuest() {
  const u = { id: 'guest-' + Date.now(), name: 'Khách', email: '', avatar: '?' };
  setUser(u);
  track('login', { method: 'guest' });
}

function setUser(user) {
  STATE.user = user;
  loadFromStorage();
  updateNavUser();
  generateAffCode();
  loadNotifications();
  saveToStorage();
  if (STATE.pendingTier) {
    const t = STATE.pendingTier;
    STATE.pendingTier = null;
    startFlow(t);
  } else {
    showScreen('s-landing');
  }
}

function updateNavUser() {
  if (!STATE.user?.name) return;
  const zone = document.getElementById('nav-auth-zone');
  zone.innerHTML = `
    <div class="nav-user" onclick="showScreen('s-dashboard')">
      <div class="nav-avatar">${STATE.user.avatar || STATE.user.name[0]}</div>
      <div class="nav-uname">${STATE.user.name}</div>
    </div>`;
}


// ═══════════════════════════════════════════════
// FLOW CONTROLLER
// Entry point for starting any tier
// ═══════════════════════════════════════════════

// ── SCROLL LISTENER REGISTRY — prevents stacking old listeners ──
let _scrollListeners = [];
function _clearScrollListeners() {
  _scrollListeners.forEach(fn => window.removeEventListener('scroll', fn));
  _scrollListeners = [];
}

/**
 * resetTierState — wipe all tier-specific state before switching tiers.
 * Call this BEFORE starting any new tier so there's zero contamination.
 */
function resetTierState() {
  // Clear answers and quiz position
  STATE.answers       = {};
  STATE.currentQ      = 0;
  STATE.savedTier     = null;
  STATE.readingPct    = 0;
  STATE.reportData    = null;   // Clear old report so wrong tier can't sneak through

  // Clear DOM state
  const gateWrap  = document.getElementById('report-gate-wrap');
  const unlocked  = document.getElementById('report-unlocked');
  const freeEl    = document.getElementById('report-free-section');
  const abContent = document.getElementById('ab-content');
  const smartCTA  = document.getElementById('smart-cta');
  const pdfZone   = document.getElementById('pdf-download-zone');
  const restartBtn = document.getElementById('restart-quiz-btn');

  if (gateWrap)  { gateWrap.style.display = 'none'; }
  if (unlocked)  { unlocked.style.display = 'none'; unlocked.innerHTML = ''; }
  if (freeEl)    { freeEl.innerHTML = ''; }
  if (abContent) { abContent.textContent = 'Đang phân tích...'; }
  if (smartCTA)  { smartCTA.classList.remove('show'); }
  if (pdfZone)   { pdfZone.style.display = 'none'; pdfZone.innerHTML = ''; }
  if (restartBtn){ restartBtn.remove(); }

  // Remove stale scroll listeners from previous tier
  _clearScrollListeners();

  console.log('[FLOW] tier state reset OK');
}

/**
 * startTierSafely — the single entry point for all tier transitions.
 * Always resets state first, then routes correctly.
 */
function startTierSafely(tier) {
  console.log(`[FLOW] startTierSafely(${tier}) — prev tier was ${STATE.currentTier}`);

  // ── Reset all tier state before doing ANYTHING ──────────
  resetTierState();
  STATE.currentTier = tier;

  // Already paid → show existing report
  if (STATE.paidTiers.includes(tier)
      && STATE.surveys?.some(s => s.tier === tier)) {
    const saved = STATE.surveys.filter(s => s.tier === tier).slice(-1)[0];
    if (saved?.aiText) {
      console.log(`[FLOW] tier ${tier} already paid — showing saved report`);
      STATE.reportData = saved;
      renderReport(tier, saved.aiText);
      return;
    }
  }

  // Otherwise always go to quiz
  console.log(`[FLOW] starting tier ${tier} — going to quiz`);
  beginQuiz(tier);
}

function startFlow(tier) {
  console.log(`[FLOW] startFlow(${tier})`);
  track('start_flow', { tier });
  startTierSafely(tier);
}

function goToNextTier() {
  const next = (STATE.currentTier || 1) + 1;
  if (next > 3) return;
  console.log(`[FLOW] goToNextTier() → tier ${next}`);
  startTierSafely(next);
}


// ═══════════════════════════════════════════════
// PAYMENT — MB Bank + confirmation flow
// ═══════════════════════════════════════════════

function showPaywall(tier) {
  STATE.currentTier = tier;
  const isPaid2 = STATE.paidTiers.includes(2);
  const basePrice = window.CONFIG.prices[`tier${tier}`];
  const upgradePrice = window.CONFIG.prices.tier3_upgrade;
  const amount = (tier === 3 && isPaid2) ? upgradePrice : basePrice;
  const amountFmt = amount.toLocaleString('vi-VN') + 'đ';

  // Populate bank info from CONFIG
  const el = id => document.getElementById(id);
  el('mb-account-display').textContent = window.CONFIG.bank.number;
  el('mb-owner-display').textContent = window.CONFIG.bank.owner;
  el('pw-amount').textContent = amountFmt;

  // Generate unique transfer reference per user
  const userId = (STATE.user?.email || '').split('@')[0]?.toUpperCase()?.slice(0, 8)
    || 'USER' + Math.floor(Math.random() * 10000);
  const ref = `AHAYTA T${tier} ${userId}`;
  el('transfer-ref').textContent = ref;

  // Show QR if image configured
  const qrEl = el('qr-section');
  if (qrEl) qrEl.style.display = 'block'; // QR always shown — embedded base64

  // Paywall hook text
  const hooks = {
    2: {
      title: '⚡ Đây là phần quyết định bạn có thể tạo ra kết quả hay không',
      body: `Bạn vừa thấy được vấn đề của mình. Nhưng biết vấn đề mà không có kế hoạch hành động thì cũng như không.
      <ul>
        <li>Phần còn lại chứa lộ trình hành động cụ thể theo từng tuần</li>
        <li>Phân tích nguyên nhân gốc rễ — không phải triệu chứng bề mặt</li>
        <li>Tác động tài chính nếu không xử lý ngay</li>
      </ul>
      Dừng lại giữa chừng là lãng phí toàn bộ thời gian bạn vừa bỏ ra.`,
    },
    3: {
      title: '💎 Bạn hiểu vấn đề — nhưng chưa có giải pháp đủ sâu',
      body: `Tầng 2 cho bạn thấy điểm nghẽn. Tầng 3 đào đến tận gốc rễ và tạo ra kế hoạch hành động chi tiết đến từng tuần.
      <ul>
        <li>Top 5 vấn đề chí mạng với tác động tài chính cụ thể</li>
        <li>Kế hoạch tuần 1–4 — hành động cụ thể mỗi ngày</li>
        <li>Checklist triển khai 15+ mục — bắt đầu ngay hôm nay</li>
      </ul>
      7 mảng kinh doanh được audit hoàn toàn. Không còn điểm mù nào.`,
    },
  };

  const feats = {
    2: ['Phân tích Five Ways đầy đủ với số liệu thực', 'Nguyên nhân gốc rễ từng điểm nghẽn', 'Lộ trình hành động 90 ngày theo tuần', 'Đề xuất giải pháp cá nhân hóa'],
    3: ['Top 5 vấn đề chí mạng + phân tích nguyên nhân', 'Tác động tài chính cụ thể nếu không xử lý', 'Kế hoạch hành động chi tiết tuần/ngày', 'Checklist triển khai 15+ mục', 'Audit 7 mảng: Marketing, Sales, Vận hành, Tài chính, Nhân sự, Sản phẩm, Quản trị'],
  };

  el('pw-badge').textContent = tier === 2 ? 'TẦNG 2 — CHẨN ĐOÁN CHUYÊN SÂU' : 'TẦNG 3 — AUDIT CHIẾN LƯỢC TOÀN DIỆN';
  el('pw-hook-title').textContent = hooks[tier].title;
  el('pw-hook-body').innerHTML = hooks[tier].body;
  el('pw-features').innerHTML = feats[tier].map(f => `<li>${f}</li>`).join('');

  // Upgrade discount note
  const upNote = el('pw-upgrade-note');
  if (tier === 3 && isPaid2) {
    upNote.style.display = 'block';
    upNote.textContent = `✅ Đã mua Tầng 2 — Chỉ cần trả thêm ${upgradePrice.toLocaleString('vi-VN')}đ (tổng đủ 7.500.000đ)`;
  } else {
    upNote.style.display = 'none';
  }

  // Reset pending state UI
  el('pw-pending').classList.remove('show');
  el('btn-transferred').disabled = false;
  el('btn-transferred').textContent = '✅ Tôi đã chuyển khoản xong';

  // Show/hide test mode elements based on CONFIG
  const testBtn = el('btn-test-bypass');
  if (testBtn) testBtn.style.display = window.CONFIG.payment_mode === 'test' ? 'block' : 'none';

  const adminWrap = el('admin-confirm-wrap');
  if (adminWrap) adminWrap.style.display = window.CONFIG.payment_mode === 'test' ? 'block' : 'none';

  showScreen('s-paywall');
  track('view_paywall', { tier, amount });
}

/**
 * TRANSFER CONFIRM — Core payment handler
 * test mode: unlock immediately
 * production mode: set pending, wait for admin/webhook
 */
function handleTransferConfirm() {
  const btn = document.getElementById('btn-transferred');
  const ref = document.getElementById('transfer-ref').textContent;
  const tier = STATE.currentTier;
  const isPaid2 = STATE.paidTiers.includes(2);
  const amount = (tier === 3 && isPaid2) ? window.CONFIG.prices.tier3_upgrade : window.CONFIG.prices[`tier${tier}`];

  track('payment_confirm_clicked', { tier, ref, amount });

  // Save payment record
  const payment = { tier, ref, amount, ts: Date.now(), status: 'pending' };
  STATE.pendingPayments.push(payment);
  saveToStorage();

  if (window.CONFIG.payment_mode === 'test') {
    // ── TEST MODE: unlock immediately ─────────────────────
    btn.disabled = true;
    btn.textContent = '✅ Test mode — Đang mở khóa...';
    payment.status = 'test_verified';
    saveToStorage();

    // Notify backend (async, non-blocking)
    createPaymentRecord(tier, ref, amount).catch(e => {});

    setTimeout(() => completePaymentAndReturn(tier), 800);

  } else {
    // ── PRODUCTION MODE: pending, wait for confirmation ───
    btn.disabled = true;
    btn.textContent = '⏳ Đã ghi nhận — Đang chờ xác nhận';

    // Show pending UI
    document.getElementById('pw-pending').classList.add('show');

    // Notify backend (async)
    createPaymentRecord(tier, ref, amount)
      .then(paymentId => {
        // Send admin email via Netlify Function
        return sendAdminEmail({ tier, ref, amount, paymentId,
          userName: STATE.user?.name, userEmail: STATE.user?.email });
      })
      .catch(e => {}); // Non-blocking

    // BACKEND HOOK: Webhook polling / auto-verify
    // When Webcake/VietQR confirms → call completePaymentAndReturn(tier)
    // fetch(window.CONFIG.api.check_payment, { method: 'POST', ... })
  }
}

/** TEST BYPASS — skip payment entirely */
function simulatePayment() {
  track('payment_test', { tier: STATE.currentTier });
  completePaymentAndReturn(STATE.currentTier);
}

/**
 * Create payment record — DEMO or real Supabase
 */
async function createPaymentRecord(tier, ref, amount) {
  if (window.CONFIG.DEMO_MODE) {
    // DEMO: return a fake payment ID instantly
    const fakeId = 'demo-pay-' + Date.now();
    console.log('[AHAYTA DEMO] Payment record created:', { fakeId, tier, ref, amount });
    return fakeId;
  }
  // PRODUCTION: call Netlify Function → Supabase
  try {
    const res = await fetch(window.CONFIG.api.create_payment, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: STATE.user?.id,
        user_name: STATE.user?.name,
        user_email: STATE.user?.email,
        tier, ref, amount,
        session_id: ref,
        status: 'pending',
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    return d.payment_id;
  } catch(e) {
    console.error('[AHAYTA] createPaymentRecord failed:', e.message);
    return null; // Non-blocking — payment still recorded locally
  }
}

/**
 * Send admin notification email — DEMO or real
 */
async function sendAdminEmail({ tier, ref, amount, paymentId, userName, userEmail }) {
  if (window.CONFIG.DEMO_MODE) {
    console.log('[AHAYTA DEMO] Admin email would be sent:', { tier, ref, amount, userName, userEmail });
    return;
  }
  // PRODUCTION: call Netlify send-email Function
  try {
    await fetch(window.CONFIG.api.send_email || window.CONFIG.email.send_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'admin_payment_notification',
        to: window.CONFIG.email.admin_email,
        subject: `[AHAYTA] Thanh toán mới — Tầng ${tier} — ${amount.toLocaleString('vi-VN')}đ`,
        data: { userName, userEmail, tier, amount, ref, paymentId,
          confirm_url: `${window.CONFIG.domain}/.netlify/functions/confirm-payment?id=${paymentId}&token=SECURE_TOKEN` },
      }),
    });
  } catch(e) {
    console.error('[AHAYTA] sendAdminEmail failed:', e.message);
  }
}

/**
 * Complete payment — called after test/admin confirms
 * CRITICAL: must navigate to report screen BEFORE unlocking DOM
 */
function completePaymentAndReturn(tier) {
  console.log(`[FLOW] completePaymentAndReturn tier ${tier}`);
  if (!STATE.paidTiers.includes(tier)) STATE.paidTiers.push(tier);
  if (!STATE.completedTiers.includes(tier)) STATE.completedTiers.push(tier);
  saveToStorage();
  track('buy_tier' + tier, { tier });

  // Navigate to report screen first, then unlock after transition
  if (STATE.reportData && STATE.reportData.tier === tier) {
    showScreen('s-report');
    setTimeout(() => unlockFullReport(), 150);
  } else {
    // No report yet — run the quiz
    beginQuiz(tier);
  }
}

/**
 * Unlock report — called after completePaymentAndReturn navigates to s-report
 */
function unlockFullReport() {
  const tier = STATE.currentTier;
  const aiText = STATE.reportData?.aiText || '';
  const isOnReport = document.getElementById('s-report')?.classList.contains('active');

  if (!isOnReport) {
    showScreen('s-report');
    setTimeout(() => _doUnlock(tier, aiText), 200);
    return;
  }
  _doUnlock(tier, aiText);
}

function _doUnlock(tier, aiText) {
  // Hide gate overlay
  const gateWrap = document.getElementById('report-gate-wrap');
  if (gateWrap) gateWrap.style.display = 'none';

  // Reveal premium content
  const unlocked = document.getElementById('report-unlocked');
  if (unlocked) {
    unlocked.style.display = 'block';
    unlocked.innerHTML = buildFullPremiumSections(aiText, tier);
    setTimeout(() => unlocked.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
  }

  // Rebuild CTA zone
  buildReportCTA(tier);

  // ── PDF DOWNLOAD BUTTON (after payment unlock) ────────
  const pdfZone = document.getElementById('pdf-download-zone');
  if (pdfZone) {
    pdfZone.innerHTML = `
      <div style="text-align:center;padding:24px;background:#f8f5f0;border:1px solid #ddd6c8;margin-top:24px;">
        <div style="font-size:15px;font-weight:600;margin-bottom:12px;">📄 Lưu báo cáo của bạn</div>
        <button onclick="downloadReportPDF(${tier})"
          style="display:inline-flex;align-items:center;gap:10px;padding:14px 28px;border:none;border-radius:2px;background:#0e1218;color:#fff;font-size:17px;font-weight:700;cursor:pointer;">
          ⬇️ Tải báo cáo PDF
        </button>
        <div style="font-size:13px;color:#7a7060;margin-top:10px;">PDF đầy đủ phân tích và kế hoạch hành động — có thể share với đội nhóm</div>
      </div>`;
    pdfZone.style.display = 'block';
  }

  // ── SALEKIT: tag as paid after unlock ─────────────────
  if (STATE.user?.email) {
    subscribeToSalekit(STATE.user.email, STATE.user.name || '',
      [`paid_tier${tier}`, 'report_unlocked'],
      buildSalekitMetadata(tier)
    ).catch(() => {});
  }

  // Hide smart CTA bar
  document.getElementById('smart-cta')?.classList.remove('show');

  // Send confirmation email to user
  if (STATE.user?.email) {
    sendUserConfirmEmail(tier).catch(() => {});
  }

  // Add notification
  addNotif({
    icon: '🎉',
    title: 'Báo cáo đã mở toàn bộ!',
    text: 'Đọc kỹ và bắt đầu hành động theo lộ trình.',
    time: 'Vừa xong',
    unread: true,
  });

  track('report_unlocked', { tier });

  // ── GOOGLE SHEET: tag as paid ─────────────────────────────
  if (STATE.user?.email) {
    const paidTag = `paid_tier${tier}`;
    sendToGoogleSheet(buildLeadData(
      STATE.user.email, STATE.user.name || '',
      [paidTag, 'report_unlocked']
    )).catch(() => {});
  }
}

/**
 * Send user confirmation email — DEMO or real
 */
async function sendUserConfirmEmail(tier) {
  if (!STATE.user?.email) return;
  if (window.CONFIG.DEMO_MODE) {
    console.log('[AHAYTA DEMO] User confirm email would be sent to:', STATE.user.email, 'tier:', tier);
    return;
  }
  // PRODUCTION
  try {
    await fetch(window.CONFIG.api.send_email || window.CONFIG.email.send_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'user_payment_confirmed',
        to: STATE.user.email,
        subject: `[AHAYTA] Báo cáo Tầng ${tier} đã được mở khóa`,
        data: {
          name: STATE.user.name,
          tier,
          tier_name: window.TIERS[tier]?.name,
          report_url: `${window.CONFIG.domain}/?return=report`,
        },
      }),
    });
  } catch(e) {
    console.error('[AHAYTA] sendUserConfirmEmail failed:', e.message);
  }
}

function copyText(id) {
  const el = document.getElementById(id);
  const text = el.textContent || el.value;
  navigator.clipboard?.writeText(text).catch(() => {});
  const orig = el.style.background;
  el.style.background = '#e8f4ee';
  setTimeout(() => el.style.background = orig, 1500);
}


// ═══════════════════════════════════════════════
// EMAIL CAPTURE — Inline, no reload
// ═══════════════════════════════════════════════

function closeEmailModal() {
  document.getElementById('email-modal').classList.add('hidden');
}

async function submitEmail() {
  const nameEl = document.getElementById('em-name');
  const emailEl = document.getElementById('em-email');
  const submitBtn = document.getElementById('em-submit');
  const errEl = document.getElementById('em-error');

  const name = nameEl?.value?.trim() || '';
  const email = emailEl?.value?.trim() || '';

  if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
    errEl.classList.add('show');
    return;
  }
  errEl.classList.remove('show');
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳';

  // Save user data
  if (STATE.user) { STATE.user.email = email; STATE.user.name = STATE.user.name || name; }
  else STATE.user = { id: 'email-' + Date.now(), name, email, avatar: name[0]?.toUpperCase() || '?' };
  STATE.emailCaptured = true;
  saveToStorage();
  updateNavUser();

  // Save to Supabase (non-blocking)
  saveUserToSupabase(name, email).catch(() => {});

  // Send welcome email (non-blocking — never block UI)
  sendWelcomeEmail(name, email).catch(e => {
    // Email failed — log only, report still opens
    if (window.CONFIG.payment_mode === 'test') console.log('[AHAYTA] Email send failed (non-blocking):', e.message);
  });

  // Close modal FIRST, then open report — smooth, no reload
  closeEmailModal();
  submitBtn.disabled = false;
  submitBtn.textContent = 'Mở báo cáo →';

  // Open report immediately
  if (emailModalCallback) emailModalCallback(email, name);
  track('email_captured', { email, name, tier: STATE.currentTier });

  // ── SALEKIT HOOK: subscribe after email capture ───────
  // Tags: ['ahayta_lead', 'tier{N}_started'] + user characteristics
  subscribeToSalekit(email, name,
    ['ahayta_lead', `tier${STATE.currentTier}_started`],
    buildSalekitMetadata(STATE.currentTier)
  ).catch(() => {}); // Non-blocking
}

let emailModalCallback = null;

function showEmailModal(onSuccess, options = {}) {
  emailModalCallback = onSuccess;
  document.getElementById('em-h').textContent = options.title || 'Nhập tên và email để xem tiếp báo cáo';
  document.getElementById('em-sub').textContent = options.sub || 'Báo cáo mở ngay lập tức — không cần chờ, không reload trang.';
  document.getElementById('email-modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('em-name')?.focus(), 100);
}

/** Inline email submit (in report gate card, no modal) */
function inlineEmailSubmit(tier) {
  const nameEl = document.getElementById('inline-name');
  const emailEl = document.getElementById('inline-email');
  const errEl = document.getElementById('inline-email-err');

  const name = nameEl?.value?.trim() || '';
  const email = emailEl?.value?.trim() || '';

  if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
    if (errEl) errEl.style.display = 'block';
    return;
  }
  if (errEl) errEl.style.display = 'none';

  if (STATE.user) { STATE.user.email = email; STATE.user.name = name || STATE.user.name; }
  else STATE.user = { id: 'inline-' + Date.now(), name, email, avatar: name[0]?.toUpperCase() || '?' };
  STATE.emailCaptured = true;
  saveToStorage();

  // Non-blocking saves
  saveUserToSupabase(name, email).catch(() => {});
  sendWelcomeEmail(name, email).catch(() => {});

  // Open report immediately — no delay
  if (tier === 1) {
    // T1: email → full unlock (no payment needed)
    showFullReport(STATE.reportData?.aiText || '', tier);
  } else {
    // T2/T3: email → show blurred preview → paywall triggers at 50% scroll
    showLockedPreview(tier, STATE.reportData?.aiText || '');
  }

  track('email_captured', { email, name, tier, source: 'inline' });

  // ── GOOGLE SHEET: capture lead on email submit ────────────
  const leadTag = `lead_tier${tier}`;
  sendToGoogleSheet(buildLeadData(email, name, [leadTag])).catch(() => {});

  // ── SALEKIT HOOK ──────────────────────────────────────────
  subscribeToSalekit(email, name,
    [leadTag, `tier${tier}_started`],
    buildSalekitMetadata(tier)
  ).catch(() => {});
}

/**
 * Save user to Supabase — DEMO or real
 */
async function saveUserToSupabase(name, email) {
  if (window.CONFIG.DEMO_MODE) {
    console.log('[AHAYTA DEMO] User would be saved to Supabase:', { name, email });
    return { id: 'demo-user-' + Date.now() };
  }
  // PRODUCTION
  try {
    const res = await fetch(window.CONFIG.api.save_user, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, tier: STATE.currentTier }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(e) {
    console.error('[AHAYTA] saveUserToSupabase failed:', e.message);
    // Non-blocking — user still captured in STATE
    return null;
  }
}

/**
 * Send welcome email — DEMO or real
 * Non-blocking — caller must .catch()
 */
async function sendWelcomeEmail(name, email) {
  if (window.CONFIG.DEMO_MODE) {
    console.log('[AHAYTA DEMO] Welcome email would be sent to:', email, 'name:', name);
    return;
  }
  // PRODUCTION
  const res = await fetch(window.CONFIG.api.send_email || window.CONFIG.email.send_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'welcome',
      to: email,
      subject: 'AHAYTA — Báo cáo chẩn đoán của bạn đã sẵn sàng',
      data: {
        name: name || 'bạn',
        tier: STATE.currentTier,
        tier_name: window.TIERS[STATE.currentTier]?.name || '',
        report_url: window.CONFIG.domain,
      },
    }),
  });
  if (!res.ok) throw new Error(`Email API HTTP ${res.status}`);
}


// ═══════════════════════════════════════════════
// QUIZ ENGINE
// ═══════════════════════════════════════════════

// Section headers for T3 navigation
const SECTION_HEADERS = {
  't3_mkt_':    { icon: '📣', title: 'Phần A — Marketing',          count: '14 câu' },
  't3_sales_':  { icon: '🤝', title: 'Phần B — Sales',             count: '13 câu' },
  't3_ops_':    { icon: '⚙️',  title: 'Phần C — Vận hành',          count: '14 câu' },
  't3_fin_':    { icon: '💰', title: 'Phần D — Tài chính',          count: '14 câu' },
  't3_hr_':     { icon: '👥', title: 'Phần E — Nhân sự',            count: '13 câu' },
  't3_prod_':   { icon: '🎯', title: 'Phần F — Sản phẩm',          count: '13 câu' },
  't3_sys_':    { icon: '🏗️',  title: 'Phần G — Hệ thống & Quản trị', count: '14 câu' },
  't3_check_':  { icon: '🔄', title: 'Phần H — Kiểm tra chéo',     count: '6 câu'  },
};

const ENCOURAGEMENTS = ['🎯 Câu trả lời rất rõ ràng!', '💡 Thông tin tuyệt vời!', '🔥 Bạn đang làm rất tốt!', '⭐ Gần xong rồi!', '💪 Xuất sắc!', '🎉 Tuyệt vời!'];
let encIdx = 0, QS = [], lastSection = '';

function beginQuiz(tier) {
  // window.TIERS is guaranteed by the sequential loader in index.html.
  // loader calls: config.js → questions.js → app.js → initApp()
  // initApp() already validated and normalized window.TIERS.
  // If we reach here, window.TIERS is ready.
  console.log(`[FLOW] beginQuiz tier ${tier}`);

  if (!window.TIERS || !window.TIERS[tier]) {
    // Should never happen after sequential load, but defensive check
    console.error('[AHAYTA] window.TIERS missing in beginQuiz. This should not happen.',
      'window.TIERS:', typeof window.TIERS);
    alert('Lỗi tải dữ liệu câu hỏi. Vui lòng reload trang (F5).');
    return;
  }

  console.log('[AHAYTA] beginQuiz tier', tier,
    '— questions:', window.TIERS[tier].qs.length, 'câu');

  STATE.currentTier = tier;
  const t = window.TIERS[tier];
  QS = t.qs;

  // Restore or reset progress
  // Only offer restore if we have saved answers for THIS exact tier
  const hasSavedProgress = STATE.savedTier === tier
    && STATE.currentQ > 0
    && Object.keys(STATE.answers).length > 0;

  if (hasSavedProgress) {
    if (!confirm(`Bạn đã làm đến câu ${STATE.currentQ + 1}/${QS.length}. Tiếp tục từ đó không?`)) {
      STATE.currentQ = 0;
      STATE.answers = {};
      STATE.savedTier = null;
    }
  } else {
    // Fresh start — clear any stale answers from a different tier
    STATE.currentQ = 0;
    STATE.answers = {};
  }
  STATE.savedTier = tier; // Mark which tier's progress is saved

  // Setup progress bar color
  const pill = document.getElementById('qtb-tier');
  pill.textContent = t.pill; pill.style.background = t.color;
  document.getElementById('prog-fill').style.background = t.color;

  // Remove this tier from completedTiers so fresh quiz isn't skipped
  STATE.completedTiers = STATE.completedTiers.filter(t => t !== tier);

  buildQuiz();
  showScreen('s-quiz');
  goQ(STATE.currentQ);
  track('start_quiz', { tier });
  console.log(`[FLOW] beginQuiz tier ${tier} — ${QS.length} câu hỏi, bắt đầu từ câu 1`);
}

function buildQuiz() {
  // Filter out any undefined/null questions (defensive guard)
  const validQS = QS.filter((q, i) => {
    if (!q || !q.id || !q.t) {
      console.warn('[AHAYTA] Skipping invalid question at index', i, ':', q);
      return false;
    }
    return true;
  });
  // Re-sync QS to only valid questions
  if (validQS.length !== QS.length) {
    console.warn('[AHAYTA] Removed', QS.length - validQS.length, 'invalid questions from quiz');
    QS = validQS;
  }
  document.getElementById('qwrap').innerHTML = QS.map((q, i) => buildCard(q, i)).join('');
}

/** Build a single question card */
function buildCard(q, i) {
  // Defensive guard
  if (!q || !q.id || !q.t) {
    console.error('[AHAYTA] buildCard: invalid question at index', i, q);
    return '';
  }
  const isLast = i === QS.length - 1;
  const t = window.TIERS[STATE.currentTier];
  const psych = q.psych ? `<div class="psych-badge">${q.psych}</div>` : '';
  const hint = q.h ? `<div class="qhint">${q.h}</div>` : '';
  let inp = '';

  if (q.t === 'text') {
    inp = `<input class="inp-text" id="i_${q.id}" placeholder="${q.ph || ''}" oninput="save('${q.id}',this.value)" autocomplete="off">`;
  } else if (q.t === 'textarea') {
    inp = `<textarea class="inp-area" id="i_${q.id}" placeholder="${q.ph || ''}" oninput="save('${q.id}',this.value)"></textarea>`;
  } else if (q.t === 'money') {
    inp = `
      <div class="money-wrap">
        <input class="money-inp" id="i_${q.id}" type="number" min="0" step="0.1"
          placeholder="${q.ph || '0'}" inputmode="decimal"
          oninput="save('${q.id}',this.value);dispMoney('${q.id}',this.value,'${q.unit || 'triệu'}')">
        <span class="money-unit">${q.unit || 'triệu'}</span>
      </div>
      <div class="money-display" id="md_${q.id}">💰 Nhập số tiền — đơn vị triệu đồng</div>
      <div class="money-guide">Ví dụ: nhập <strong>150</strong> = 150.000.000đ &nbsp;·&nbsp; nhập <strong>2.5</strong> = 2.500.000đ</div>`;
  } else if (q.t === 'choice') {
    inp = `<div class="choices">${q.opts.map((opt, ci) =>
      `<button class="choice" id="c_${q.id}_${ci}"
        onclick="pick('${q.id}',${ci},'${opt.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'\\"')}',this,${i})">
        <div class="c-check"></div><span>${opt}</span>
      </button>`
    ).join('')}</div>`;
  } else if (q.t === 'slider') {
    inp = `
      <div class="slider-disp" id="sv_${q.id}">${q.def}${q.unit}</div>
      <input class="slider-inp" type="range" id="i_${q.id}"
        min="${q.min}" max="${q.max}" value="${q.def}" inputmode="none"
        oninput="document.getElementById('sv_${q.id}').textContent=this.value+'${q.unit}';save('${q.id}',this.value)">
      <div class="slider-lbls"><span>${q.min}${q.unit}</span><span>${q.max}${q.unit}</span></div>`;
  }

  const btnCls = t.colorName === 'sage' ? 'btn-sage' : t.colorName === 'gold' ? 'btn-gold' : 'btn-navy';
  const btnTxt = isLast ? I18N[LANG].analyze : I18N[LANG].next;
  const btnAct = isLast ? 'submitQuiz()' : `nextQ(${i + 1})`;

  return `
    <div class="qcard" id="qc_${i}">
      ${psych}
      <div class="qnum">Câu ${i + 1} / ${QS.length}</div>
      <div class="qtext">${q.q}</div>
      ${hint}
      ${inp}
      <div class="qnav" id="qnav_${i}">
        ${i > 0 ? `<button class="btn-back" onclick="goQ(${i - 1})">${I18N[LANG].back}</button>` : '<div></div>'}
        <button class="btn-next ${btnCls}" onclick="${btnAct}">${btnTxt}</button>
      </div>
    </div>`;
}

/** Navigate to question index */
function goQ(idx) {
  document.querySelectorAll('.qcard').forEach(c => c.classList.remove('active'));
  const card = document.getElementById(`qc_${idx}`);
  if (!card) return;
  card.classList.add('active');
  STATE.currentQ = idx;

  // Update progress
  const pct = Math.round(((idx + 1) / QS.length) * 100);
  document.getElementById('prog-fill').style.width = pct + '%';
  document.getElementById('prog-pct').textContent = `${idx + 1}/${QS.length} · ${pct}%`;

  // Update T3 section header
  if (STATE.currentTier === 3) updateSectionHeader(QS[idx]?.id || '');

  // Restore saved answer for this question
  restoreAnswer(idx);

  saveProgress();

  // AUTO-SCROLL to question area — key UX improvement
  const qwrap = document.getElementById('qwrap');
  if (qwrap) {
    const topOffset = qwrap.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({ top: Math.max(0, topOffset), behavior: 'smooth' });
  }

  track('quiz_q', { tier: STATE.currentTier, q: idx, pct });
}

function restoreAnswer(idx) {
  const q = QS[idx];
  if (!q || STATE.answers[q.id] === undefined) return;
  const inp = document.getElementById(`i_${q.id}`);
  if (inp) inp.value = STATE.answers[q.id];
  if (q.t === 'money') dispMoney(q.id, STATE.answers[q.id], q.unit);
  if (q.t === 'slider') {
    const sv = document.getElementById(`sv_${q.id}`);
    if (sv) sv.textContent = STATE.answers[q.id] + (q.unit || '');
  }
  if (q.t === 'choice') {
    q.opts?.forEach((opt, ci) => {
      const btn = document.getElementById(`c_${q.id}_${ci}`);
      if (btn && STATE.answers[q.id] === opt) {
        btn.classList.add('selected');
        const ck = btn.querySelector('.c-check');
        if (ck) ck.textContent = '✓';
      }
    });
  }
}

function updateSectionHeader(qid) {
  const bar = document.getElementById('section-header-bar');
  for (const [prefix, info] of Object.entries(SECTION_HEADERS)) {
    if (qid.startsWith(prefix)) {
      if (lastSection !== prefix) {
        lastSection = prefix;
        document.getElementById('shb-icon').textContent = info.icon;
        document.getElementById('shb-title').textContent = info.title;
        document.getElementById('shb-count').textContent = info.count;
        bar.classList.add('show');
      }
      return;
    }
  }
  bar.classList.remove('show');
}

function nextQ(idx) {
  const card = document.getElementById(`qc_${idx - 1}`);
  if (card) showEncourage(card);
  goQ(idx);
}

function showEncourage(container) {
  if (Math.random() > 0.45) return;
  const existing = container.querySelector('.encourage');
  if (existing) existing.remove();
  const d = document.createElement('div');
  d.className = 'encourage';
  d.textContent = ENCOURAGEMENTS[encIdx++ % ENCOURAGEMENTS.length];
  const nav = container.querySelector('.qnav');
  if (nav) nav.before(d);
  setTimeout(() => d.remove(), 2800);
}

function save(id, v) { STATE.answers[id] = v; }

function pick(id, ci, v, el, qIdx) {
  STATE.answers[id] = v;
  document.querySelectorAll(`[id^="c_${id}_"]`).forEach(b => {
    b.classList.remove('selected');
    const ck = b.querySelector('.c-check');
    if (ck) ck.textContent = '';
  });
  el.classList.add('selected');
  const ck = el.querySelector('.c-check');
  if (ck) ck.textContent = '✓';
  // Auto-advance on choice selection
  if (qIdx < QS.length - 1) {
    const card = document.getElementById(`qc_${qIdx}`);
    if (card) showEncourage(card);
    setTimeout(() => goQ(qIdx + 1), 380);
  }
}

function dispMoney(id, v, unit) {
  const el = document.getElementById('md_' + id);
  if (!el) return;
  const n = parseFloat(v);
  if (isNaN(n) || v === '') {
    el.innerHTML = '💰 Nhập số tiền — đơn vị triệu đồng';
    return;
  }
  el.innerHTML = `💰 = <strong>${new Intl.NumberFormat('vi-VN').format(n * 1_000_000)} đồng</strong>`;
}


// ═══════════════════════════════════════════════
// SUBMIT + AI ANALYSIS
// ═══════════════════════════════════════════════

async function submitQuiz() {
  const tier = STATE.currentTier;
  console.log(`[FLOW] complete tier ${tier}`);
  track('complete_tier' + tier, { tier });
  if (!STATE.completedTiers.includes(tier)) STATE.completedTiers.push(tier);
  saveToStorage();

  // Show loading screen
  const t = window.TIERS[tier];
  document.getElementById('loading-h').textContent = `AHAYTA đang phân tích ${t.name}...`;
  document.getElementById('loading-steps').innerHTML = t.loadSteps.map(s => `<div class="l-step">${s}</div>`).join('');
  showScreen('s-loading');
  animateLoading();

  // ── AI ANALYSIS ─────────────────────────────────────────────
  // DEMO_MODE → skip API, use rich local fallback immediately
  // PRODUCTION → call Claude API with 8s timeout, fallback on error
  // ─────────────────────────────────────────────────────────────
  let aiText = '';

  if (window.CONFIG.DEMO_MODE) {
    // Generate data-driven report locally — no API call, no wait
    console.log('[AHAYTA] DEMO_MODE: generating local report...');
    aiText = fallbackAnalysis(tier);
  } else {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 2000,
          messages: [{ role: 'user', content: buildPrompt(tier) }],
        }),
      });
      clearTimeout(timeoutId);
      const d = await res.json();
      aiText = d.content?.[0]?.text || '';
      if (!aiText) throw new Error('Empty Claude response');
      console.log('[AHAYTA] Claude API OK');
    } catch(e) {
      console.log('[AHAYTA] Claude API unavailable, using local fallback:', e.message);
      aiText = fallbackAnalysis(tier);
    }
  }

  // Save report
  STATE.reportData = { tier, answers: { ...STATE.answers }, aiText, date: new Date().toISOString() };
  STATE.surveys.push({ ...STATE.reportData, score: calcOverallScore() });
  saveToStorage();

  // Non-blocking CRM sync
  sendToCRM({ event: 'report_generated', tier, ...STATE.answers });

  try {
    renderReport(tier, aiText);
  } catch(renderErr) {
    console.error('[AHAYTA] renderReport crashed:', renderErr);
    // Force navigate to report screen with emergency content
    aiText = fallbackAnalysis(tier);
    STATE.reportData = { tier, answers: { ...STATE.answers }, aiText, date: new Date().toISOString() };
    showScreen('s-report');
    renderReport(tier, aiText);
  }
}

/**
 * AI Prompt — upgraded for contradiction detection + financial impact
 * Tone: CEO/McKinsey consultant. No generic AI output.
 */
function buildPrompt(tier) {
  const a = STATE.answers;
  const getV = (...keys) => keys.map(k => a[k]).find(v => v) || '';
  const getN = (...keys) => parseFloat(keys.map(k => a[k]).find(v => v) || 0) || 0;

  // Financial data
  const rev    = getN('t1_revenue','t3_current_revenue');
  const profit = getN('t1_profit','t3_current_profit');
  const fixed  = getN('t2_fixed_cost','t3_fin_d3');
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;
  const goal_rev  = getN('t2_goal_2026','t3_fin_d10');
  const goal_prof = getN('t2_goal_2026','t3_fin_d11');
  const gap_rev   = goal_rev > rev ? Math.round(goal_rev - rev) : 0;
  const gap_prof  = goal_prof > profit ? Math.round(goal_prof - profit) : 0;
  const breakeven = fixed > 0 ? `${fixed}tr/tháng` : 'chưa khai báo';

  // Business context
  const bizName    = getV('t1_name','t3_why_want_B').split(/[—–]/)[0].trim() || 'doanh nghiệp';
  const industry   = getV('t1_industry') || 'chưa rõ ngành';
  const teamSize   = getV('t1_team') || 'chưa rõ';
  const yearsOp    = getV('t1_years') || 'chưa rõ';
  const locations  = getV('t1_locations') || 'chưa rõ';
  const bizModel   = getV('t1_model') || 'chưa rõ';

  // Key pain signals (read directly from answers)
  const ops        = getV('t1_ops_level','t3_ops_c2');
  const repeat     = getV('t1_repeat_rate');
  const mktSustain = getV('t1_ad_dependence');
  const mainCh     = getV('t1_main_channel');
  const bottleneck = getV('t1_bottleneck_main','t3_core_disease');
  const pain       = getV('t1_biggest_pain');
  const dream      = getV('t1_dream');
  const readiness  = getV('t1_readiness','t2_commitment','t3_check_h2');
  const invest     = getV('t1_invest_range','t2_budget');
  const identity   = getV('t1_working_style');

  // T2+ signals
  const convRate     = getV('t2_conversion_rate') || '?';
  const bestChannel  = getV('t2_lead_source_main','t3_mkt_a14') || 'chưa rõ';
  const worstChannel = '' || '';
  const mktBudget    = getN('t2_ad_spend','t3_fin_d3');
  const upsell       = getV('t2_upsell_system','t3_sales_b7');
  const sop          = getV('t2_sop_level','t3_ops_c2');
  const keyPerson    = getV('t2_dependency','t3_hr_e3');
  const hrProblem    = getV('t2_hiring') || '';
  const bestProduct  = getV('t2_best_product','t3_prod_f2') || '';
  const guarantee    = getV('t2_guarantee','t3_prod_f8') || '';
  const ltv          = getV('t2_ltv') || 'chưa rõ';
  const churnRate    = getV('t2_churn_rate','t3_hr_e3') || 'chưa rõ';
  const referral     = getV('t2_referral_program') || '';
  const priceHist    = getV('t2_price_increase') || '';
  const priceBasis   = getV('t2_pricing_method') || '';
  const salesScript  = getV('t2_sales_script') || '';
  const followUp     = getV('t2_goal_2026') || '';
  const techTools    = getV('t2_tech_level','t3_sys_g3') || '';
  const timeAlloc    = getV('t2_dependency') || '';
  const gaiBottle    = getV('t3_core_disease') || bottleneck;

  // Contradiction detection (data-driven)
  const contradictions = [];
  if (mktSustain?.includes('sụp đổ') && mainCh?.includes('Rất thấp'))
    contradictions.push('Tuyên bố CAC thấp nhưng dừng ads = sụp đổ doanh thu. Thực tế: CAC cao hơn nhiều so với nhận thức — đây là điểm mù nguy hiểm.');
  if (ops?.includes('tự động') && sop?.includes('chưa có'))
    contradictions.push('Nói vận hành gần tự động nhưng SOP chưa được document — mâu thuẫn. Vận hành thực tế vẫn phụ thuộc vào người, không phải hệ thống.');
  if (rev > 0 && profit <= 0)
    contradictions.push(`Doanh thu ${rev}tr/tháng nhưng lợi nhuận ≤ 0 — đang lỗ hoặc có chi phí ẩn chưa tính. Cần audit chi phí ngay.`);
  if (repeat?.includes('50%') && upsell?.includes('Chưa có'))
    contradictions.push('50%+ khách quay lại nhưng không có upsell system — đang để ~20% doanh thu tiềm năng bị bỏ qua mỗi tháng.');
  if (parseFloat(convRate) < 10 && mktBudget > 15)
    contradictions.push(`Chi ${mktBudget}tr/tháng marketing nhưng tỷ lệ chuyển đổi chỉ ${convRate}% — ROI marketing rất kém. Marketing không phải vấn đề, tỷ lệ chốt mới là vấn đề.`);
  if (keyPerson?.includes('100%') && goal_rev > rev * 2)
    contradictions.push(`Mục tiêu tăng gấp đôi doanh thu nhưng vận hành 100% phụ thuộc chủ — không thể scale mà không giải quyết bottleneck này trước.`);

  // Financial loss estimate
  const loss_margin  = margin < 20 && rev > 0 ? Math.round(rev * (0.20 - margin/100)) : 0;
  const loss_churn   = rev > 0 ? Math.round(rev * 0.12) : 0;
  const loss_upsell  = !upsell?.includes('tốt') && rev > 0 ? Math.round(rev * 0.18) : 0;
  const total_loss   = loss_margin + loss_churn + loss_upsell;

  // Build rich context string
  const dataCtx = `
THÔNG TIN DOANH NGHIỆP:
- Tên/Mô tả: ${bizName} | Ngành: ${industry} | Quy mô: ${teamSize} | Hoạt động: ${yearsOp}
- Địa điểm: ${locations} | Mô hình: ${bizModel}

TÀI CHÍNH:
- Doanh thu: ${rev}tr/tháng | Lợi nhuận: ${profit}tr/tháng | Biên: ${margin}%
- Chi phí cố định: ${breakeven}
- Mục tiêu 2026: ${goal_rev}tr DT / ${goal_prof}tr LN → Gap: thêm ${gap_rev}tr DT và ${gap_prof}tr LN/tháng
- Ước tính tiền đang mất: ~${total_loss}tr/tháng (biên yếu ${loss_margin}tr + churn ${loss_churn}tr + upsell bỏ qua ${loss_upsell}tr)

ĐIỂM NGHẼN NHẬN THỨC:
- Bottleneck tự nhận: ${bottleneck}
- Nỗi đau tương lai: ${pain}
- Khao khát: ${dream}
- Sẵn sàng thay đổi: ${readiness}
- Phong cách chủ DN: ${identity}
- Ngân sách đầu tư: ${invest}

MARKETING:
- Nếu dừng ads: ${mktSustain}
- Kênh chính: ${mainCh}
- Kênh tốt nhất: ${bestChannel}
- Kênh kém nhất: ${worstChannel}
- Ngân sách marketing: ${mktBudget}tr/tháng
- Conv rate: ${convRate}%
- Referral program: ${referral}

SALES:
- Upsell system: ${upsell}
- Kịch bản sales: ${salesScript}
- Lịch sử tăng giá: ${priceHist}
- Định giá theo: ${priceBasis}
- LTV khách hàng: ${ltv}
- Churn rate: ${churnRate}

VẬN HÀNH:
- Mức độ vận hành: ${ops}
- SOP status: ${sop}
- Công cụ kỹ thuật: ${techTools}
- Phân bổ thời gian chủ: ${timeAlloc}
- Key person risk: ${keyPerson}

NHÂN SỰ:
- Vấn đề nhân sự: ${hrProblem}

SẢN PHẨM:
- Sản phẩm biên cao: ${bestProduct}
- Cam kết kết quả: ${guarantee}

MÂU THUẪN PHÁT HIỆN (${contradictions.length}):
${contradictions.length > 0 ? contradictions.map((c,i) => `${i+1}. ${c}`).join('\n') : 'Dữ liệu tương đối nhất quán'}

DỮ LIỆU BỔ SUNG T3: ${JSON.stringify(a).slice(0,400)}`;

  // Structure varies by tier
  const freeStructure = `
EXECUTIVE DIAGNOSIS: [1–2 câu cứng về thực trạng thực sự — đọc vào số liệu, không mở đầu bằng "Dựa vào". Bắt thẳng vào điểm. Nếu phát hiện mâu thuẫn → nêu luôn]

ROOT CAUSE: [Chuỗi nhân quả 3 cấp. KHÔNG dừng ở triệu chứng. Ví dụ cấu trúc: "Vấn đề bề mặt là X → nguyên nhân là Y → gốc rễ là Z". Phải specific với doanh nghiệp này.]

HIDDEN LOSS: [Tính bằng số. ${rev}tr DT × % gap × tháng. 3 nguồn: (1) biên thấp hơn chuẩn ngành = ~${loss_margin}tr/tháng, (2) churn ước tính = ~${loss_churn}tr/tháng, (3) upsell bỏ qua = ~${loss_upsell}tr/tháng. TỔNG: ~${total_loss}tr/tháng = ~${total_loss*12}tr/năm]

RISK TIMELINE:
- 3 tháng không thay đổi: [cụ thể, có số, có cơ chế]
- 6 tháng không thay đổi: [hậu quả leo thang — cạnh tranh, nhân sự, dòng tiền]
- 12 tháng không thay đổi: [kịch bản tệ nhất xác suất cao]`;

  const lockedStructure = `
STRATEGIC LEVERS: [3 đòn bẩy cụ thể của DOANH NGHIỆP NÀY — không generic. Mỗi lever: (a) Tại sao đòn bẩy này phù hợp dựa trên data, (b) Nó unlock cái gì, (c) Step-by-step triển khai 3-5 bước, (d) KPI theo dõi hàng tuần, (e) Kết quả kỳ vọng sau 30/60 ngày]

QUICK WINS: [3–5 việc có thể làm trong 7 ngày — phải liên quan trực tiếp đến data user đã điền. Không generic. Mỗi win: tên rõ, ai làm, deadline, impact ước tính. Không viết "gọi 5 khách" nếu không có bối cảnh cụ thể.]

ACTION PLAN PDCA:
Plan — [Mục tiêu SMART 90 ngày: số cụ thể, đo được, timeline rõ]
Do — [Top 5 hành động ưu tiên: ai làm, bao giờ, cần gì]
Check — [5 KPI theo dõi hàng tuần: số liệu cụ thể, không phải "review kết quả"]
Act — [Trigger điều chỉnh: nếu KPI X không đạt tuần Y thì làm Z cụ thể]

ROADMAP:
30 ngày — [Milestone cụ thể, đo được, dựa trên gap ${gap_rev}tr/tháng]
60 ngày — [Milestone tiếp theo: kết quả trung gian cần đạt]
90 ngày — [Kết quả cuối: so với baseline ${rev}tr DT, ${profit}tr LN, ${margin}% biên]`;

  const t3Extra = `
DEEP AUDIT FINDINGS:
Marketing (đánh giá từ data): [nhận định dựa trên ${bestChannel}, ${mktSustain}, conv ${convRate}%]
Sales (đánh giá từ data): [dựa trên upsell status, script, price strategy]
Operations (đánh giá từ data): [dựa trên SOP, key person risk, time allocation]
Finance (đánh giá từ data): [dựa trên margin ${margin}%, breakeven ${breakeven}]
HR (đánh giá từ data): [dựa trên key person risk, turnover, hrProblem]
Product (đánh giá từ data): [dựa trên best product, guarantee, pipeline]
Governance: [hệ thống đo lường, báo cáo, data-driven decision]

TOP 5 CRITICAL ISSUES: [5 vấn đề theo thứ tự ưu tiên — mỗi vấn đề: tên + evidence từ data + tác động tài chính ước tính + deadline xử lý]

CHECKLIST TRIỂN KHAI:
1. [hành động cụ thể, bắt đầu bằng động từ]
2. [...]
3. [...]
4. [...]
5. [...]
6. [...]
7. [...]
8. [...]
9. [...]
10. [...]
11. [...]
12. [...]
13. [...]
14. [...]
15. [...]`;

  const structure = freeStructure + lockedStructure + (tier === 3 ? t3Extra : '');

  return `Bạn là Management Consultant cấp cao — không phải AI viết template. Bạn vừa xem xong toàn bộ dữ liệu của doanh nghiệp này.

NGUYÊN TẮC VIẾT:
- Mỗi câu phải có giá trị — không có câu dẫn, không mở đầu sáo rỗng
- Tất cả nhận định phải có evidence từ data phía dưới
- Số liệu phải xuất hiện — ước tính có cơ sở, không nói chung chung
- Giọng văn: advisor ngồi đối diện với chủ doanh nghiệp — thẳng, sắc, không nịnh
- Phát hiện và chỉ thẳng mâu thuẫn trong data
- FREE PART (không lặp): EXECUTIVE DIAGNOSIS, ROOT CAUSE, HIDDEN LOSS, RISK TIMELINE
- LOCKED PART (quan trọng hơn): STRATEGIC LEVERS, QUICK WINS, ACTION PLAN PDCA, ROADMAP ${tier===3?', DEEP AUDIT, TOP 5, CHECKLIST':''}

${dataCtx}

Viết theo đúng cấu trúc (giữ nguyên key để parse):
${structure}`;
}

function fallbackAnalysis(tier) {
  const a = STATE.answers;
  const getV = (...keys) => keys.map(k => a[k]).find(v => v) || '';
  const getN = (...keys) => parseFloat(keys.map(k => a[k]).find(v => v) || 0) || 0;

  // ── Dữ liệu thô từ câu trả lời ─────────────────────────
  // ── T1 fields ─────────────────────────────────────────
  const rev        = getN('t1_revenue','t3_current_revenue');
  const profit     = getN('t1_profit','t3_current_profit');
  const margin     = rev > 0 ? Math.round(profit / rev * 100) : 0;
  const team       = getV('t1_team_size');
  const industry   = getV('t1_industry') || 'chưa ghi rõ ngành';
  const bizName    = (getV('t1_name') || 'Doanh nghiệp').split(/[—–]/)[0].trim();
  const bottleneck = getV('t1_bottleneck_main','t3_biggest_pain_now') || 'chưa xác định rõ';
  const ops        = getV('t1_ops_level','t3_ops_dependency');
  const repeat     = getV('t1_repeat_rate','t2_repeat_rate');
  const mkt        = getV('t1_ad_dependence');
  const mainCh     = getV('t1_main_channel','t2_lead_source_main');
  const pain       = getV('t1_biggest_pain','t2_biggest_blocker');
  const readiness  = getV('t1_readiness');
  const invest     = getV('t1_invest_range');
  const identity   = getV('t1_working_style') || '';

  // ── T2 fields (correct IDs from new T2 question bank) ─
  const goal_rev   = getN('t2_goal_2026','t3_target_revenue_12month') * (a.t3_target_revenue_12month?.includes('1.5') ? 1.5 : a.t3_target_revenue_12month?.includes('2 lần') ? 2 : 1) || getN('t2_goal_2026');
  const goal_prof  = getN('t2_goal_2026') * 0.2 || 0;
  const gap        = goal_rev > rev ? Math.round(goal_rev - rev) : 0;
  const upsell     = getV('t2_upsell_system');
  const sop        = getV('t2_sop_level','t3_sop_current');
  const keyPerson  = getV('t2_dependency','t3_ops_dependency');
  const convRate   = getV('t2_conversion_rate','t3_conversion_current') || 'chưa đo';
  const bestCh     = getV('t2_lead_source_main','t1_main_channel') || 'chưa xác định';
  const mktBudget  = getN('t2_ad_spend','t3_mkt_budget_current');
  const bestProd   = getV('t2_best_product','t3_best_product_current') || '';
  const aov        = getN('t2_aov','t3_aov_current');
  const cac        = getN('t2_cac');
  const ltv        = getV('t2_ltv','t3_target_revenue_12month') || 'chưa rõ';
  const churnRate  = getV('t2_churn_rate','t3_cashflow_current') || 'chưa đo';
  const nps        = getV('t2_nps','t3_net_promoter') || '';
  const pricePow   = getV('t2_pricing_power') || '';
  const cashFlow   = getV('t2_cash_flow','t3_cashflow_current') || '';
  const techLevel  = getV('t2_tech_level','t3_tools_current') || '';
  const hiring     = getV('t2_hiring') || '';
  const salesScript= getV('t2_sales_script','t3_sales_script') || '';
  const guarantee  = getV('t2_guarantee','t3_guarantee_current') || '';
  const referral   = getV('t2_referral_program','t3_referral_current') || '';
  const priceMeth  = getV('t2_pricing_method','t3_pricing_method') || '';
  const priceInc   = getV('t2_price_increase','t3_price_last_increase') || '';
  const dreamState = getV('t1_dream_action') || '';

  // ── Phân tích tài chính ─────────────────────────────────
  const chuanNganh  = 28;
  const matMargin   = margin < chuanNganh && rev > 0 ? Math.round(rev * (chuanNganh - margin) / 100) : 0;
  const matChurn    = rev > 0 ? Math.round(rev * 0.13) : 0;
  const matUpsell   = !upsell?.includes('tốt') && rev > 0 ? Math.round(rev * 0.17) : 0;
  const tongMat     = matMargin + matChurn + matUpsell;
  const matNam      = tongMat * 12;

  // ── Phát hiện mâu thuẫn ─────────────────────────────────
  const mauThuan = [];
  if (mkt?.includes('sụp đổ') && mainCh?.includes('Rất thấp'))
    mauThuan.push('Bạn nói chi phí tìm khách thấp — nhưng nếu dừng quảng cáo, doanh thu sụp đổ. Đây là mâu thuẫn: thực tế chi phí tìm khách đang cao hơn nhiều so với nhận thức, và doanh nghiệp đang bị kênh quảng cáo "giữ con tin".');
  if (ops?.includes('tự động') && (sop?.includes('chưa') || sop?.includes('ít')))
    mauThuan.push('Bạn mô tả vận hành "gần tự động" — nhưng quy trình chưa được viết ra. Không có tài liệu quy trình = không có hệ thống, vận hành vẫn chạy bằng trí nhớ và thói quen cá nhân.');
  if ((repeat?.includes('50%') || repeat?.includes('cao')) && (upsell?.includes('Chưa') || upsell?.includes('không')))
    mauThuan.push(`Khách hàng tin tưởng đủ để quay lại — nhưng chưa có cách nào để bán thêm cho họ. Đây là tiền đang nằm trên bàn: ~${matUpsell}tr/tháng từ tệp khách sẵn có.`);
  if (rev > 0 && profit <= 0)
    mauThuan.push(`Doanh thu ${rev}tr/tháng nhưng không còn lại gì. Có chi phí ẩn chưa được tính, hoặc cơ cấu chi phí đang mất kiểm soát — cần rà soát ngay.`);

  // ── Đọc cách người dùng diễn đạt ───────────────────────
  // "Cách bạn làm một việc là cách bạn làm mọi việc"
  const styleSignals = [];
  if (bottleneck && bottleneck.length > 20) {
    // Họ dùng câu dài = tư duy phân tích, thích chi tiết
    styleSignals.push('phân tích kỹ trước khi hành động');
  }
  if (pain && pain.length < 30) {
    // Họ dùng câu ngắn = thực dụng, muốn thẳng vào vấn đề
    styleSignals.push('thực dụng, ưu tiên kết quả cụ thể');
  }
  if (readiness?.includes('ngay') || readiness?.includes('sẵn sàng')) {
    styleSignals.push('quyết đoán, sẵn sàng hành động');
  }
  if (invest && (invest.includes('lớn') || invest.includes('tất cả'))) {
    styleSignals.push('tư duy đầu tư dài hạn, không ngại rủi ro');
  }
  const phongCachStr = styleSignals.length > 0
    ? `\nQua cách bạn mô tả vấn đề, có thể nhận ra bạn là người ${styleSignals.join(', ')}. Điều này giải thích tại sao bottleneck "${bottleneck}" tồn tại lâu — không phải vì bạn không nhìn thấy, mà vì cách bạn tiếp cận vấn đề chưa khớp với bản chất của nó.`
    : '';

  // ── Chọn đòn bẩy theo đúng đặc điểm doanh nghiệp ──────
  const phụThuocAds  = mkt?.includes('sụp đổ') || mkt?.includes('ads');
  const khachTrungThanh = repeat?.includes('50') || repeat?.includes('cao') || repeat?.includes('subscription');
  const nguiChinh    = keyPerson?.includes('100%') || keyPerson?.includes('nghiêm');
  const tyLeChot     = parseFloat(convRate) > 0 && parseFloat(convRate) < 12;

  const donBay1 = !upsell?.includes('tốt')
    ? {
        ten: 'Xây hệ thống bán thêm và bán chéo',
        taiBao: `${khachTrungThanh ? 'Bạn đã có tệp khách quay lại tốt — nhưng chưa có cách khai thác họ.' : 'Khách đã mua là tệp dễ bán nhất.'} Chi phí bán thêm cho khách hiện tại bằng 1/5 chi phí tìm khách mới. Đây là đòn bẩy doanh thu không cần marketing.`,
        buoc: ['Xác định sản phẩm/dịch vụ có lợi nhuận cao nhất', 'Viết kịch bản đề xuất thêm 3 câu — ngắn gọn, tự nhiên', 'Thử với 10 khách tiếp theo, đo tỷ lệ đồng ý', 'Nếu >20% đồng ý: chuẩn hóa và đào tạo cả đội', 'Mở rộng: xây gói combo, gói nâng cấp'],
        chiSo: 'Giá trị đơn hàng trung bình, tỷ lệ bán thêm thành công mỗi tuần',
        kyVong: `+${Math.round(rev * 0.15)}–${Math.round(rev * 0.22)}tr/tháng trong 30 ngày đầu`
      }
    : {
        ten: 'Chương trình giới thiệu và giữ chân khách hàng',
        taiBao: 'Khách trung thành là tài sản chưa được khai thác. Một chương trình giới thiệu đơn giản tạo nguồn khách hàng chất lượng cao với chi phí tìm khách bằng 0.',
        buoc: ['Chọn 20 khách trung thành nhất, liên hệ cá nhân', 'Đề xuất ưu đãi giới thiệu — đơn giản, dễ hiểu', 'Theo dõi qua mã hoặc link riêng', 'Ghi nhận và cảm ơn người giới thiệu công khai', 'Mở rộng nếu tỷ lệ chuyển đổi >15%'],
        chiSo: 'Số lượt giới thiệu mỗi tháng, tỷ lệ chuyển đổi từ giới thiệu, giá trị vòng đời khách từ kênh này',
        kyVong: `+${Math.round(rev * 0.08)}–${Math.round(rev * 0.15)}tr/tháng từ tháng 2`
      };

  const donBay2 = phụThuocAds
    ? {
        ten: 'Giảm phụ thuộc quảng cáo — xây kênh tự nhiên song song',
        taiBao: `Phụ thuộc 100% vào quảng cáo trả phí là rủi ro sinh tồn: chi phí tăng mỗi năm 15-20%, thuật toán thay đổi bất ngờ. Mỗi ngày không có kênh tự nhiên là một ngày rủi ro tích lũy thêm.`,
        buoc: ['Tính chi phí tìm khách chính xác từng kênh đang dùng', 'Bắt đầu tạo nội dung dựa trên kiến thức chuyên môn của bạn', 'Xây nội dung trả lời đúng câu hỏi khách hàng hay tìm kiếm', 'Thiết kế quy trình thu thập đánh giá từ khách hàng hài lòng', 'Mục tiêu: kênh tự nhiên chiếm 30% khách hàng mới trong 90 ngày'],
        chiSo: 'Tỷ lệ khách từ kênh tự nhiên vs quảng cáo, chi phí tìm khách theo kênh, thời gian hoàn vốn',
        kyVong: `Giảm ${Math.round((mktBudget||10)*0.2)}–${Math.round((mktBudget||10)*0.35)}tr/tháng chi phí quảng cáo trong 90 ngày`
      }
    : {
        ten: `Nhân đôi kết quả từ kênh ${bestCh || 'đang tốt nhất'}`,
        taiBao: 'Nguyên tắc 80/20: kênh đang cho kết quả tốt nhất xứng đáng nhận 80% nguồn lực. Đào sâu vào điểm mạnh, không dàn trải.',
        buoc: ['Rà soát toàn bộ: tỷ lệ chuyển đổi từng bước của kênh này', 'Tìm điểm rò rỉ lớn nhất (khách thoát nhiều nhất ở đâu)', 'Thử nghiệm thông điệp và hình thức trên cùng kênh', 'Tăng ngân sách vào kênh tốt nhất, cắt kênh kém', 'Đo chi phí tìm khách và lợi nhuận trên chi tiêu quảng cáo hàng tuần'],
        chiSo: 'Tỷ lệ chuyển đổi từng bước, chi phí trên mỗi khách hàng, lợi nhuận trên chi tiêu quảng cáo',
        kyVong: `+${Math.round(rev * 0.12)}–${Math.round(rev * 0.18)}tr/tháng với cùng ngân sách`
      };

  const donBay3 = nguiChinh
    ? {
        ten: 'Thoát bottleneck cá nhân — xây hệ thống tự vận hành',
        taiBao: `Doanh nghiệp phụ thuộc vào chủ là giới hạn sinh học. Bạn không thể nhân bản chính mình — nhưng bạn có thể nhân bản quy trình. Mỗi việc chỉ bạn mới làm được là một cái bẫy bạn đang nhốt mình vào.`,
        buoc: ['Liệt kê toàn bộ việc chỉ bạn mới làm được', 'Chọn 3 việc tốn thời gian nhất', 'Viết quy trình thực hiện — từng bước, đủ rõ để người mới học được', 'Đào tạo 1 người, quan sát, điều chỉnh', 'Mục tiêu: giảm 50% thời gian bạn làm trực tiếp trong 90 ngày'],
        chiSo: 'Số quy trình đã viết và đang được dùng, thời gian chủ trong vận hành hàng ngày, số việc được ủy quyền thành công',
        kyVong: 'Giải phóng 20–30 tiếng/tuần trong 90 ngày'
      }
    : {
        ten: 'Tối ưu lợi nhuận — tăng biên mà không cần thêm khách',
        taiBao: `Biên lợi nhuận ${margin}% chưa tối ưu. Tăng lên ${Math.min(margin+8, 35)}% với cùng doanh thu ${rev}tr nghĩa là thêm ${rev > 0 ? Math.round(rev*0.08)+'tr/tháng' : '8% lợi nhuận'} — không cần thêm một đồng quảng cáo.`,
        buoc: ['Rà soát chi phí: phân loại cố định vs thay đổi, tìm chỗ lãng phí', 'Xem lại cách định giá: bạn đang tính theo chi phí hay theo giá trị mang lại?', 'Ưu tiên bán sản phẩm/dịch vụ có lợi nhuận cao nhất', 'Đàm phán lại với nhà cung cấp lớn nhất', 'Thử nghiệm gói dịch vụ cao cấp hơn với biên lợi nhuận tốt hơn'],
        chiSo: 'Biên lợi nhuận gộp hàng tuần, doanh thu theo từng sản phẩm/dịch vụ, chi phí cố định vs thay đổi',
        kyVong: `Tăng biên lên ${Math.min(margin+7, 35)}% trong 60 ngày = +${Math.round(rev*0.07)}tr lợi nhuận/tháng`
      };

  // ── Quick Wins theo đúng bối cảnh ───────────────────────
  const qw1 = !upsell?.includes('tốt')
    ? `Trong 48 tiếng: Viết một kịch bản đề xuất thêm cho ${bestProd || 'sản phẩm có lợi nhuận cao nhất'} — không cần phức tạp, chỉ 3 câu. Thử ngay với khách tiếp theo.`
    : `Trong 48 tiếng: Gọi điện cho 3 khách trung thành nhất, hỏi thẳng "Bạn sẽ giới thiệu chúng tôi cho ai?" — đây là nguồn khách hàng mới với chi phí bằng 0.`;
  const qw2 = tyLeChot
    ? `Trong 3 ngày: Ghi âm lại 3 cuộc tư vấn hoặc bán hàng gần đây nhất, nghe lại, xác định chỗ khách hay từ chối nhất. Đó là lý do tỷ lệ chốt thấp — không phải vì quảng cáo yếu.`
    : `Trong 3 ngày: Tính chi phí tìm khách chính xác từng kênh đang dùng — không phải ước tính mà phải có số thật. Quyết định ngân sách tiếp theo phải dựa vào con số này.`;
  const qw3 = nguiChinh
    ? `Trong 5 ngày: Chọn 1 việc bạn đang làm mỗi ngày. Viết quy trình thực hiện — đủ rõ để người khác làm theo. Giao cho 1 người thử. Đây là bước đầu tiên thoát khỏi bẫy phụ thuộc cá nhân.`
    : `Trong 5 ngày: Gọi điện 5 khách đã mua nhưng im lặng hơn 60 ngày, hỏi thẳng lý do chưa quay lại. Cuộc gọi này có giá trị hơn 10 bài quảng cáo — và miễn phí.`;
  const qw4 = `Trong 7 ngày: Lập bảng theo dõi 5 con số mỗi thứ Hai: doanh thu tuần, số khách mới, số khách quay lại, tỷ lệ chốt, chi phí tiếp thị. Không cần phần mềm phức tạp — bảng tính là đủ. Không đo được thì không cải thiện được.`;
  const qw5 = bestProd
    ? `Trong 7 ngày: Cân nhắc tăng giá ${bestProd} thêm 10–15%. Sản phẩm/dịch vụ tốt nhất thường còn nhiều dư địa về giá — thử với khách mới trước để đo phản ứng.`
    : '';

  // ── Xây báo cáo đầy đủ ──────────────────────────────────
  const mauThuanBlock = mauThuan.length > 0
    ? `\n⚠️ Phát hiện mâu thuẫn trong dữ liệu:\n${mauThuan.map((m,i) => `${i+1}. ${m}`).join('\n')}\n`
    : '';

  const tinhTrangMargin = profit <= 0
    ? `đang lỗ — chi phí đang nuốt toàn bộ doanh thu`
    : margin < 10 ? `biên lợi nhuận ${margin}% — nguy hiểm, gần điểm hòa vốn`
    : margin < 20 ? `biên lợi nhuận ${margin}% — dưới chuẩn ngành, đang để tiền rò rỉ`
    : margin < 30 ? `biên lợi nhuận ${margin}% — chấp nhận được, còn dư địa cải thiện rõ`
    : `biên lợi nhuận ${margin}% — tốt, nhưng cần bảo vệ và nhân rộng`;

  const baocao =
`EXECUTIVE DIAGNOSIS: ${bizName}${rev > 0 ? ` — doanh thu ${rev}tr/tháng, ${tinhTrangMargin}` : ' — dữ liệu tài chính chưa đủ để phân tích chính xác'}. Điểm nghẽn bạn xác định là "${bottleneck}" — nhưng đó là triệu chứng, không phải nguyên nhân. Vấn đề thực nằm sâu hơn: doanh nghiệp đang vận hành theo cách không thể lớn hơn mà không kéo theo gánh nặng cá nhân của người lãnh đạo.${phongCachStr}${mauThuanBlock}

ROOT CAUSE: Triệu chứng bề mặt: "${bottleneck}". Tầng đầu tiên — nguyên nhân trực tiếp: ${phụThuocAds ? 'phụ thuộc vào quảng cáo trả phí tạo vòng lặp chi phí tăng không kiểm soát được' : khachTrungThanh ? 'có tệp khách quay lại tốt nhưng giá trị mỗi khách chưa được tối ưu' : 'vận hành phụ thuộc vào quyết định của chủ ở mọi cấp độ'}. Tầng thứ hai — nguyên nhân sâu hơn: thiếu hệ thống biến tương tác thành doanh thu định kỳ — mỗi chu kỳ bán hàng phải bắt đầu lại từ đầu, chi phí tích lũy theo cấp số nhân trong khi kết quả tăng tuyến tính. Tầng gốc rễ — nguyên nhân thực sự: không có cơ chế đo lường và cải thiện liên tục — quyết định dựa trên cảm nhận, không có vòng phản hồi, không thể biết điều gì đang thực sự hoạt động.

${rev > 0
? `HIDDEN LOSS: ${rev > 0 ? `Ước tính ${tongMat}tr/tháng đang mất âm thầm — không xuất hiện trong sổ sách nhưng hoàn toàn có thể lấy lại:
- Biên lợi nhuận thấp hơn chuẩn ngành (chuẩn ${chuanNganh}%): ~${matMargin}tr/tháng
- Khách rời đi không giữ lại được (ước tính 13%): ~${matChurn}tr/tháng
- Cơ hội bán thêm/bán chéo bị bỏ qua: ~${matUpsell}tr/tháng
Tổng: ~${tongMat}tr/tháng × 12 tháng = ~${matNam}tr/năm đang để rơi.` : `3 nguồn tiền đang mất âm thầm mà không có trong sổ sách:
- Biên lợi nhuận thấp hơn chuẩn ngành 28%: đang để mất % lợi nhuận mỗi tháng
- Khách rời đi không được giữ lại: ước tính mất 10–15% doanh thu mỗi tháng
- Cơ hội bán thêm bị bỏ qua: thêm 15–20% doanh thu từ khách hiện có chưa được khai thác
Điền doanh thu thực tế vào Tầng 2 để tính con số cụ thể.`}
Con số này không đến từ thị trường khó — nó đến từ hệ thống chưa được tối ưu.`
: `HIDDEN LOSS: Bạn chưa điền doanh thu cụ thể — không thể tính số tiền đang mất chính xác. Nhưng với doanh nghiệp cùng ngành, quy mô tương tự:
- Biên lợi nhuận thấp hơn chuẩn 28%: thường mất 10–25% doanh thu mỗi tháng
- Khách rời đi không giữ lại được: thường mất 10–15% doanh thu
- Cơ hội bán thêm bị bỏ qua: thường mất 15–20% doanh thu tiềm năng
→ Điền doanh thu ở Tầng 2 để có con số chính xác cho doanh nghiệp của bạn.`}

RISK TIMELINE:
- 3 tháng không thay đổi: ${phụThuocAds ? 'Chi phí quảng cáo tiếp tục tăng 15–20%/năm, biên lợi nhuận co lại thêm 3–5 điểm %.' : 'Điểm nghẽn hiện tại tích lũy — mỗi khách mới thêm gánh nặng, không thêm lợi nhuận tương xứng.'} ${gap > 0 ? `Khoảng cách ${gap}tr đến mục tiêu sẽ không tự thu hẹp.` : ''}
- 6 tháng không thay đổi: Đối thủ có hệ thống tốt hơn bắt đầu lấy khách từ tệp của bạn. Nhân sự giỏi cảm thấy không có đường phát triển rõ ràng — rủi ro nghỉ việc tăng. Dòng tiền bất ổn vì thiếu doanh thu định kỳ.
- 12 tháng không thay đổi: Doanh nghiệp chạm trần cứng — không thể tăng doanh thu mà không tăng người, không tăng người mà không mất kiểm soát chất lượng. Người lãnh đạo kiệt sức hoặc chấp nhận tăng trưởng 0% như một "chiến lược ổn định". Đây không phải ổn định — đây là trì hoãn vấn đề với lãi suất kép.

STRATEGIC LEVERS:
Đòn bẩy 1 — ${donBay1.ten}:
Tại sao với doanh nghiệp này: ${donBay1.taiBao}
Các bước triển khai: ${donBay1.buoc.map((b,i) => `(${i+1}) ${b}`).join(' → ')}
Chỉ số theo dõi: ${donBay1.chiSo}
Kết quả kỳ vọng: ${donBay1.kyVong}

Đòn bẩy 2 — ${donBay2.ten}:
Tại sao với doanh nghiệp này: ${donBay2.taiBao}
Các bước triển khai: ${donBay2.buoc.map((b,i) => `(${i+1}) ${b}`).join(' → ')}
Chỉ số theo dõi: ${donBay2.chiSo}
Kết quả kỳ vọng: ${donBay2.kyVong}

Đòn bẩy 3 — ${donBay3.ten}:
Tại sao với doanh nghiệp này: ${donBay3.taiBao}
Các bước triển khai: ${donBay3.buoc.map((b,i) => `(${i+1}) ${b}`).join(' → ')}
Chỉ số theo dõi: ${donBay3.chiSo}
Kết quả kỳ vọng: ${donBay3.kyVong}

QUICK WINS:
1. ${qw1}
2. ${qw2}
3. ${qw3}
4. ${qw4}
${qw5 ? '5. ' + qw5 : ''}

ACTION PLAN PDCA:
Kế hoạch — Mục tiêu 90 ngày cụ thể và đo được: (1) Tăng biên lợi nhuận lên ${Math.min(margin+7, 35)}% từ ${margin}% hiện tại. (2) Tăng tỷ lệ khách quay lại thêm 15–20%. (3) Giảm 30% thời gian người lãnh đạo trong vận hành trực tiếp. ${goal_rev > rev ? `(4) Thu hẹp khoảng cách doanh thu còn ${Math.round(gap * 0.5)}tr (từ ${gap}tr hiện tại).` : ''}
Triển khai — Tuần 1–2: xây hệ thống bán thêm + thiết lập bảng theo dõi chỉ số hàng tuần. Tuần 3–4: viết tài liệu quy trình 3 hoạt động quan trọng nhất + rà soát chi phí tiếp thị. Tháng 2: tối ưu kênh tiếp thị dựa trên dữ liệu tuần 1–4, xây chương trình chăm sóc khách sau mua. Tháng 3: đánh giá toàn bộ, nhân rộng những gì hiệu quả, loại bỏ những gì không.
Kiểm tra — 5 chỉ số theo dõi mỗi thứ Hai: (1) Doanh thu tuần so với tuần trước. (2) Số khách mới so với khách quay lại. (3) Tỷ lệ bán thêm thành công. (4) Số quy trình đã viết và đang được sử dụng. (5) Thời gian người lãnh đạo trong vận hành hàng ngày.
Điều chỉnh — Nếu tỷ lệ bán thêm <10% sau 2 tuần: xem lại kịch bản, tăng thực hành. Nếu doanh thu không tăng sau 4 tuần: kiểm tra tỷ lệ chuyển đổi từng bước — vấn đề ở khâu bán hàng chứ không phải tiếp thị. Nếu quy trình không được tuân thủ: đơn giản hóa, không phải phức tạp hóa. Nguyên tắc: thay đổi một biến mỗi lần, đo kết quả, quyết định dựa trên số liệu thực.

ROADMAP:
30 ngày — Các mốc bắt buộc: Hệ thống bán thêm hoạt động và có dữ liệu đầu tiên. 3 tài liệu quy trình cốt lõi hoàn thành và đã thử nghiệm. Bảng theo dõi chỉ số tuần được thiết lập và cả đội biết dùng. Biên lợi nhuận tăng ít nhất 2 điểm % so với hiện tại. Người lãnh đạo giảm được ít nhất 5 tiếng/tuần trong vận hành trực tiếp.
60 ngày — Các mốc tiếp theo: Tỷ lệ khách quay lại tăng rõ rệt và đo được được. Ít nhất 1 nhân viên xử lý độc lập 2–3 quy trình cốt lõi mà không cần hỏi. Doanh thu tăng ${rev > 0 ? Math.round(rev*0.10)+'–'+Math.round(rev*0.15)+'tr/tháng' : '10–15% so với hiện tại'}. Có ít nhất 1 kênh giới thiệu hoặc kênh tự nhiên đang hoạt động.
90 ngày — Kết quả đo được so với hôm nay: Biên lợi nhuận đạt ${Math.min(margin+7, 35)}%+. Người lãnh đạo giảm 25–35% thời gian vận hành trực tiếp. Doanh thu tăng ${rev > 0 ? Math.round(rev*0.15)+'–'+Math.round(rev*0.25)+'tr/tháng' : '15–25% so với hiện tại'}. ${gap > 0 ? `Khoảng cách đến mục tiêu ${goal_rev}tr giảm xuống còn ${Math.round(gap*0.5)}tr.` : 'Hệ thống đủ vững để bắt đầu kế hoạch mở rộng tiếp theo.'} Doanh nghiệp có thể vận hành 5 ngày mà không cần sự hiện diện trực tiếp của người lãnh đạo.`;

  // T3 thêm phần kiểm toán chuyên sâu
  const kiemToanT3 = tier < 3 ? '' :
`
DEEP AUDIT FINDINGS:
Tiếp thị: ${phụThuocAds ? `Phụ thuộc hoàn toàn vào quảng cáo trả phí — kênh ${bestCh} là kênh chính. Rủi ro cao: thuật toán thay đổi hoặc tài khoản bị gián đoạn = doanh thu về 0. Cần xây kênh tự nhiên song song trong 90 ngày.` : `Kênh hiệu quả nhất là ${bestCh}. Tỷ lệ chuyển đổi ${convRate}% — ${parseFloat(convRate) < 15 ? 'thấp hơn chuẩn, điểm nghẽn ở khâu tư vấn/chốt, không phải ở nhận biết thương hiệu.' : 'chấp nhận được, tập trung tối ưu giá trị đơn hàng thay vì tăng số lượng.'}`}
Bán hàng: Hệ thống bán thêm ${upsell?.includes('tốt') ? 'đang hoạt động tốt — tập trung nâng chất lượng và tự động hóa' : `chưa có hoặc chưa hiệu quả — đang mất ~${matUpsell}tr/tháng`}. Tỷ lệ chuyển đổi ${convRate}% cần theo dõi từng bước, không phải tổng thể.
Vận hành: ${nguiChinh ? `Phụ thuộc cá nhân ở mức NGHIÊM TRỌNG — doanh nghiệp phụ thuộc gần hoàn toàn vào người lãnh đạo. Đây là điểm thất bại duy nhất và giới hạn mở rộng cứng.` : 'Vận hành ở mức ổn định nhưng chưa được hệ thống hóa đủ để mở rộng.'} Tài liệu quy trình: ${sop?.includes('đầy đủ') ? 'tốt' : 'cần cải thiện — ưu tiên viết quy trình cho các hoạt động tạo ra doanh thu trước.'}.
Tài chính: Biên ${margin}% so với chuẩn ngành ${chuanNganh}% — ${margin < chuanNganh ? `chênh lệch ${chuanNganh - margin} điểm % = ~${matMargin}tr/tháng đang để mất. Ưu tiên rà soát chi phí và xem lại cách định giá.` : 'biên tốt, tập trung giữ và nhân rộng thông qua sản phẩm/dịch vụ có lợi nhuận cao.'}
Nhân sự: ${nguiChinh ? 'Rủi ro phụ thuộc nhân sự cao — quá tập trung vào 1–2 người chủ chốt. Cần đào tạo người thay thế cho từng vị trí quan trọng.' : 'Cơ cấu nhân sự ổn định. Tập trung vào chỉ số cá nhân và hệ thống đánh giá hiệu suất rõ ràng.'}
Sản phẩm/Dịch vụ: ${bestProd ? `${bestProd} là sản phẩm/dịch vụ có lợi nhuận cao nhất — ưu tiên đây trong tiếp thị và bán thêm.` : 'Cần xác định rõ sản phẩm/dịch vụ có lợi nhuận cao nhất và tập trung vào đó trong mọi quyết định.'}
Quản trị: Hệ thống đo lường và báo cáo chưa đủ để ra quyết định dựa trên dữ liệu. Cần bảng theo dõi chỉ số đơn giản được xem xét hàng tuần — không cần phần mềm phức tạp.

TOP 5 CRITICAL ISSUES:
1. [${nguiChinh ? 'Phụ thuộc cá nhân nghiêm trọng' : 'Thiếu hệ thống quy trình'}] — ${nguiChinh ? `Doanh nghiệp phụ thuộc vào người lãnh đạo gần hoàn toàn. Không thể mở rộng, rủi ro nghỉ bệnh = tê liệt. Xử lý trong 60 ngày.` : `Thiếu tài liệu quy trình chuẩn hóa. Lãng phí ${rev > 0 ? '~'+Math.round(rev*0.10)+'tr/tháng' : 'nhiều thời gian và chi phí'} do sai sót và làm lại. Xử lý trong 45 ngày.`}
2. [${!upsell?.includes('tốt') ? 'Chưa có hệ thống bán thêm' : 'Tỷ lệ giữ chân khách thấp'}] — Đang mất ~${matUpsell}tr/tháng từ khách hàng hiện có. Đây là cơ hội dễ nhất và nhanh nhất. Xử lý trong 14 ngày.
3. [Biên lợi nhuận thấp hơn chuẩn ngành] — Chênh lệch ${Math.max(0, chuanNganh - margin)} điểm % = ~${matMargin}tr/tháng × 12 = ~${matMargin*12}tr/năm. Cần rà soát chi phí và xem lại định giá. Xử lý trong 30 ngày.
4. [${phụThuocAds ? 'Phụ thuộc quảng cáo trả phí' : 'Thiếu hệ thống đo lường'}] — ${phụThuocAds ? `Phụ thuộc một kênh duy nhất. Nếu quảng cáo bị gián đoạn hoặc chi phí tăng đột biến, không có phương án dự phòng. Xử lý trong 90 ngày.` : `Quyết định quan trọng đang dựa trên cảm nhận. Không đo = không cải thiện được = không mở rộng được. Xử lý trong 7 ngày.`}
5. [Khách rời đi ẩn] — ~13% doanh thu biến mất mỗi tháng qua khách không quay lại mà không có hệ thống nào giữ lại. ~${matChurn}tr/tháng × 12 = ~${matChurn*12}tr/năm. Xử lý trong 30 ngày.

CHECKLIST TRIỂN KHAI:
1. Tính biên lợi nhuận chính xác từng sản phẩm/dịch vụ
2. Xác định 3 sản phẩm/dịch vụ có biên lợi nhuận cao nhất
3. Viết kịch bản đề xuất thêm 3 câu cho sản phẩm tốt nhất
4. Thử nghiệm bán thêm với 5 khách tiếp theo, đo tỷ lệ đồng ý
5. Tính chi phí tìm khách chính xác từng kênh tiếp thị đang dùng
6. Cắt kênh có chi phí tìm khách cao nhất, tăng cho kênh tốt nhất
7. Lập bảng theo dõi 5 chỉ số hàng tuần bằng công cụ đơn giản
8. Gọi điện 5 khách không mua lại trong 60 ngày qua
9. Viết tài liệu quy trình cho hoạt động vận hành tốn thời gian nhất
10. Giao tài liệu đó cho 1 nhân viên thực hiện thử, đo kết quả
11. Thiết kế chương trình khách hàng thân thiết hoặc giới thiệu đơn giản
12. Xem xét tăng giá sản phẩm/dịch vụ tốt nhất thêm 10–15%
13. Xây quy trình chào đón khách mới (3 điểm tiếp xúc trong 7 ngày đầu)
14. Đặt lịch họp xem xét chỉ số cố định mỗi thứ Hai — không bỏ
15. Cam kết 1 thay đổi mỗi tuần, đo kết quả, quyết định bước tiếp theo`;

  try {
    return baocao + kiemToanT3;
  } catch(e) {
    console.error('[AHAYTA] fallbackAnalysis error:', e);
    // Emergency fallback — never crash loading screen
    return `EXECUTIVE DIAGNOSIS: Hệ thống đang phân tích dữ liệu của bạn.

ROOT CAUSE: Dữ liệu đã được ghi nhận đầy đủ. Báo cáo đang được tạo.

HIDDEN LOSS: ~${tongMat}tr/tháng ước tính từ các điểm chưa tối ưu.

RISK TIMELINE:
- 3 tháng không thay đổi: Điểm nghẽn hiện tại tiếp tục tích lũy.
- 6 tháng không thay đổi: Ảnh hưởng đến cạnh tranh và nhân sự.
- 12 tháng không thay đổi: Giới hạn tăng trưởng cứng.

STRATEGIC LEVERS:
Đòn bẩy 1 — Tối ưu hệ thống bán hàng:
Tại sao với doanh nghiệp này: Tăng tỷ lệ chốt và giá trị đơn hàng không cần thêm marketing.
Các bước triển khai: (1) Đo tỷ lệ chốt hiện tại → (2) Xác định bước mất khách nhiều nhất → (3) Cải thiện bước đó → (4) Đo lại → (5) Nhân rộng
Chỉ số theo dõi: Tỷ lệ chốt, giá trị đơn hàng trung bình
Kết quả kỳ vọng: +15–25% doanh thu trong 60 ngày

Đòn bẩy 2 — Tăng tỷ lệ khách quay lại:
Tại sao với doanh nghiệp này: Khách cũ mua lại tốn chi phí thấp hơn 5 lần so với khách mới.
Các bước triển khai: (1) Xác định khách chưa mua lại 60 ngày → (2) Liên hệ cá nhân → (3) Tìm lý do → (4) Đề xuất phù hợp → (5) Xây quy trình chăm sóc
Chỉ số theo dõi: Tỷ lệ quay lại, doanh thu từ khách cũ
Kết quả kỳ vọng: +10–20% doanh thu trong 90 ngày

Đòn bẩy 3 — Chuẩn hóa vận hành:
Tại sao với doanh nghiệp này: Vận hành ổn định = nền tảng để scale không mất kiểm soát.
Các bước triển khai: (1) Liệt kê 10 việc quan trọng nhất → (2) Viết quy trình top 3 → (3) Đào tạo → (4) Đo chất lượng → (5) Cải thiện
Chỉ số theo dõi: Số quy trình document, tỷ lệ lỗi, thời gian chủ trong vận hành
Kết quả kỳ vọng: Giảm 30% phụ thuộc cá nhân trong 90 ngày

QUICK WINS:
1. Trong 48 giờ: Gọi điện 3 khách đã mua nhưng chưa quay lại — hỏi lý do.
2. Trong 3 ngày: Tính chi phí tìm khách chính xác từng kênh đang dùng.
3. Trong 5 ngày: Viết quy trình cho 1 công việc đang tốn thời gian nhất.
4. Trong 7 ngày: Lập bảng theo dõi 5 chỉ số hàng tuần — doanh thu, khách mới, khách quay lại, tỷ lệ chốt, chi phí marketing.

ACTION PLAN PDCA:
Kế hoạch — Mục tiêu 90 ngày: Tăng doanh thu 15–25%, tăng tỷ lệ quay lại 20%, giảm 30% thời gian vận hành trực tiếp.
Triển khai — Tuần 1–2: Đo baseline → Tuần 3–4: Cải thiện điểm yếu nhất → Tháng 2: Tối ưu → Tháng 3: Scale.
Kiểm tra — 5 KPI mỗi thứ Hai: Doanh thu, khách mới, quay lại, tỷ lệ chốt, chi phí marketing.
Điều chỉnh — Nếu không thấy cải thiện sau 3 tuần: thay đổi 1 biến duy nhất và đo lại.

ROADMAP:
30 ngày — Có data baseline đầy đủ, đã cải thiện điểm yếu nhất.
60 ngày — Doanh thu tăng rõ rệt, hệ thống quay lại hoạt động.
90 ngày — Vận hành ổn định hơn, chủ giảm thời gian trực tiếp 25–30%.`;
  }
}






// ═══════════════════════════════════════════════
// REPORT RENDERING — Gated flow
// T1: email → full report
// T2: email → 50% preview → paywall 499k → full
// T3: email → 40% preview → paywall 7001k → full
// ═══════════════════════════════════════════════


// ═══════════════════════════════════════════════
// RADAR CHART — SVG thuần, không cần thư viện
// Dữ liệu từ câu trả lời thực tế của user
// Gọi sau renderReport() → chèn vào #report-radar
// ═══════════════════════════════════════════════

function calcRadarScores() {
  const a = STATE.answers || {};
  const rev    = parseFloat(a.t1_revenue || a.t2_fixed_cost  || a.t3_fin_d1 || 0) || 0;
  const profit = parseFloat(a.t1_profit  || a.t2_break_even|| a.t3_fin_d2 || 0) || 0;
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;

  // Mỗi trục: { label, score 0-100, color, note }
  const axes = [
    {
      label: 'Tiếp thị',
      score: (() => {
        const mkt = a.t1_ad_dependence || '';
        if (mkt.includes('organic') || mkt.includes('tự nhiên')) return 82;
        if (mkt.includes('vẫn duy trì') || mkt.includes('không ảnh hưởng')) return 62;
        if (mkt.includes('sụp đổ') || mkt.includes('dừng')) return 18;
        return 40;
      })(),
      note: a.t1_ad_dependence ? '' : '(chưa đủ dữ liệu)',
    },
    {
      label: 'Bán hàng',
      score: (() => {
        const ups = a.t2_upsell_system || '';
        const conv = parseFloat(a.t2_conversion_rate || 0);
        let s = ups.includes('tốt') ? 78 : ups.includes('thủ công') ? 52 : ups.includes('nhắc') ? 38 : 25;
        if (conv > 0) s = Math.round((s + Math.min(conv * 4, 80)) / 2);
        return s;
      })(),
      note: (!a.t2_upsell_system && !a.t2_conversion_rate) ? '(chưa đủ dữ liệu)' : '',
    },
    {
      label: 'Lợi nhuận',
      score: (() => {
        if (margin <= 0) return 8;
        if (margin < 10) return 22;
        if (margin < 20) return 42;
        if (margin < 30) return 65;
        if (margin < 40) return 80;
        return 92;
      })(),
      note: rev === 0 ? '(chưa đủ dữ liệu)' : `biên ${margin}%`,
    },
    {
      label: 'Giữ chân KH',
      score: (() => {
        const rep = a.t1_repeat_rate || '';
        if (rep.includes('subscription') || rep.includes('Hàng tháng')) return 90;
        if (rep.includes('50%') || rep.includes('60%') || rep.includes('70%')) return 68;
        if (rep.includes('30') || rep.includes('40%')) return 48;
        if (rep.includes('1 lần') || rep.includes('ít')) return 18;
        return 35;
      })(),
      note: !a.t1_repeat ? '(chưa đủ dữ liệu)' : '',
    },
    {
      label: 'Vận hành',
      score: (() => {
        const ops = a.t1_ops_level || a.t3_ops_c2 || '';
        if (ops.includes('tự động hoàn toàn')) return 90;
        if (ops.includes('tự động') || ops.includes('Khá')) return 65;
        if (ops.includes('vài') || ops.includes('một số')) return 42;
        if (ops.includes('phụ thuộc') || ops.includes('tôi')) return 20;
        return 35;
      })(),
      note: !a.t1_ops ? '(chưa đủ dữ liệu)' : '',
    },
    {
      label: 'Đội ngũ',
      score: (() => {
        const key = a.t2_dependency || '';
        const team = a.t1_team_size || '';
        let s = key.includes('100%') ? 22
              : key.includes('nghiêm trọng') ? 38
              : key.includes('một số') ? 58
              : 68;
        if (team.includes('1–5') || team.includes('1-5')) s = Math.min(s, 55);
        return s;
      })(),
      note: !a.t2_dependency ? '(chưa đủ dữ liệu)' : '',
    },
    {
      label: 'Hệ thống',
      score: (() => {
        const sop = a.t2_sop_level || a.t3_ops_c2 || '';
        if (sop.includes('đầy đủ') || sop.includes('bài bản')) return 85;
        if (sop.includes('nhưng') || sop.includes('một số')) return 55;
        if (sop.includes('vài') || sop.includes('ít')) return 35;
        if (sop.includes('chưa') || sop.includes('không')) return 15;
        return 30;
      })(),
      note: !a.t2_sop_level ? '(chưa đủ dữ liệu)' : '',
    },
    {
      label: 'Mở rộng',
      score: (() => {
        const ops = a.t1_ops_level || '';
        const sop = a.t2_sop_level || '';
        const key = a.t2_dependency || '';
        let s = 50;
        if (ops.includes('tự động')) s += 20;
        if (sop.includes('đầy đủ')) s += 15;
        if (key.includes('100%')) s -= 25;
        if (key.includes('một số')) s += 5;
        return Math.max(10, Math.min(95, s));
      })(),
      note: '',
    },
  ];

  return axes;
}

function buildRadarChart(axes) {
  // Larger viewBox with generous padding for labels
  const W = 480, H = 420;
  const cx = 240, cy = 210;   // center
  const R = 120;               // spoke radius — kept smaller to leave room for labels
  const LABEL_R = R + 38;     // label radius — text starts here
  const N = axes.length;
  const step = (2 * Math.PI) / N;
  const angle = (i) => -Math.PI / 2 + i * step;

  const pt = (i, r) => ({
    x: cx + r * Math.cos(angle(i)),
    y: cy + r * Math.sin(angle(i)),
  });

  // Grid rings
  const rings = [20, 40, 60, 80, 100];
  const gridSVG = rings.map(v => {
    const pts = axes.map((_, i) => pt(i, R * v / 100));
    const d = pts.map((p, i) => `${i===0?'M':'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + 'Z';
    return `<path d="${d}" fill="none" stroke="rgba(200,146,42,0.18)" stroke-width="${v===100?1.5:1}"/>`;
  }).join('');

  // Spoke lines
  const spokesSVG = axes.map((_, i) => {
    const p = pt(i, R);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="rgba(200,146,42,0.25)" stroke-width="1"/>`;
  }).join('');

  // Data polygon
  const dataPts = axes.map((ax, i) => pt(i, R * Math.min(ax.score, 100) / 100));
  const dataPath = dataPts.map((p, i) => `${i===0?'M':'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + 'Z';
  const avg = Math.round(axes.reduce((s, a) => s + a.score, 0) / N);
  const fillColor = avg >= 65 ? 'rgba(39,89,74,0.2)' : avg >= 40 ? 'rgba(200,146,42,0.2)' : 'rgba(184,56,40,0.2)';
  const strokeColor = avg >= 65 ? '#27594a' : avg >= 40 ? '#c8922a' : '#b83828';

  const dataSVG = `
    <path d="${dataPath}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2.5" stroke-linejoin="round"/>
    ${dataPts.map((p, i) => {
      const col = axes[i].score >= 65 ? '#27594a' : axes[i].score >= 40 ? '#c8922a' : '#b83828';
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
    }).join('')}`;

  // Labels — use foreignObject-style placement via SVG text with careful anchoring
  const labelSVG = axes.map((ax, i) => {
    const lp = pt(i, LABEL_R);
    // Determine text-anchor based on x position relative to center
    const dx = lp.x - cx;
    const textAnchor = dx < -8 ? 'end' : dx > 8 ? 'start' : 'middle';
    const scoreCol = ax.score >= 65 ? '#27594a' : ax.score >= 40 ? '#c8922a' : '#b83828';

    // Clamp label position to stay within viewBox
    const lx = Math.max(8, Math.min(W - 8, lp.x));
    const ly = Math.max(14, Math.min(H - 8, lp.y));

    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}"
      text-anchor="${textAnchor}" dominant-baseline="middle"
      font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#0e1218">
      <tspan>${ax.label}</tspan>
      <tspan dx="4" font-size="13" font-weight="800" fill="${scoreCol}">${ax.score}</tspan>
    </text>`;
  }).join('');

  // Ring value labels — position at top-right of outermost ring
  const ringLabels = [40, 70, 100].map(v => {
    const p = pt(1, R * v / 100); // position along spoke 1 (top-right area)
    return `<text x="${(p.x+3).toFixed(1)}" y="${p.y.toFixed(1)}" font-size="9" fill="rgba(0,0,0,0.3)" font-family="Arial,sans-serif" dominant-baseline="middle">${v}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"
    style="width:100%;max-width:100%;height:auto;display:block;overflow:visible;">
    ${gridSVG}${spokesSVG}${dataSVG}${labelSVG}${ringLabels}
    <text x="${cx}" y="${cy-6}" text-anchor="middle" font-family="Arial,sans-serif"
      font-size="28" font-weight="800" fill="${strokeColor}">${avg}</text>
    <text x="${cx}" y="${cy+16}" text-anchor="middle" font-family="Arial,sans-serif"
      font-size="11" fill="#7a7060">/100</text>
  </svg>`;
}

function buildHorizontalBars(axes) {
  return axes.map(ax => {
    const col = ax.score >= 65 ? '#27594a' : ax.score >= 40 ? '#c8922a' : '#b83828';
    const bg  = ax.score >= 65 ? 'rgba(39,89,74,0.08)' : ax.score >= 40 ? 'rgba(200,146,42,0.08)' : 'rgba(184,56,40,0.08)';
    return `
      <div style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span style="font-size:14px;font-weight:600;color:#0e1218;">${ax.label}</span>
          <span style="font-size:14px;font-weight:800;color:${col};">${ax.score}${ax.note ? ' <span style="font-size:11px;color:#aaa;">'+ax.note+'</span>' : ''}</span>
        </div>
        <div style="height:8px;background:#f0ece4;border-radius:4px;overflow:hidden;">
          <div style="height:100%;width:${ax.score}%;background:${col};border-radius:4px;transition:width 1s ease;"></div>
        </div>
      </div>`;
  }).join('');
}


// ═══════════════════════════════════════════════════════════
// RICH REPORT CHARTS & SVG ILLUSTRATIONS
// Pure SVG — no libraries, renders in browser + PDF
// ═══════════════════════════════════════════════════════════

/** Gauge chart — single KPI score 0-100 */
function buildGaugeChart(score, label, color, subLabel) {
  const pct = Math.min(100, Math.max(0, score));
  const angle = -150 + (pct / 100) * 300; // -150° to +150°
  const rad = (a) => a * Math.PI / 180;
  const cx = 80, cy = 72, r = 56;
  // Arc path helper
  const arcPath = (startDeg, endDeg, radius) => {
    const x1 = cx + radius * Math.cos(rad(startDeg));
    const y1 = cy + radius * Math.sin(rad(startDeg));
    const x2 = cx + radius * Math.cos(rad(endDeg));
    const y2 = cy + radius * Math.sin(rad(endDeg));
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M${x1.toFixed(1)},${y1.toFixed(1)} A${radius},${radius} 0 ${large} 1 ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };
  // Needle
  const nx = cx + (r - 8) * Math.cos(rad(angle));
  const ny = cy + (r - 8) * Math.sin(rad(angle));
  const col = score >= 65 ? '#27594a' : score >= 40 ? '#c8922a' : '#b83828';

  return `<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:160px;height:auto;">
    <!-- Track -->
    <path d="${arcPath(-150,-90,r)}" fill="none" stroke="#f5c6c6" stroke-width="8" stroke-linecap="round"/>
    <path d="${arcPath(-90,-30,r)}" fill="none" stroke="#fde8c8" stroke-width="8" stroke-linecap="round"/>
    <path d="${arcPath(-30,30,r)}" fill="none" stroke="#d4e8d4" stroke-width="8" stroke-linecap="round"/>
    <path d="${arcPath(30,150,r)}" fill="none" stroke="#b8dcc8" stroke-width="8" stroke-linecap="round"/>
    <!-- Value arc -->
    <path d="${arcPath(-150,angle,r)}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" opacity="0.9"/>
    <!-- Needle -->
    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${col}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="4" fill="${col}"/>
    <!-- Score -->
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="800" fill="${col}">${pct}</text>
    <text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="sans-serif" font-size="7" fill="#999">/100</text>
    <!-- Label -->
    <text x="${cx}" y="95" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="600" fill="#0e1218">${label}</text>
    ${subLabel ? `<text x="${cx}" y="88" text-anchor="middle" font-family="sans-serif" font-size="7" fill="#aaa">${subLabel}</text>` : ''}
  </svg>`;
}

/** Multi-gauge row — renders 4 gauges for key metrics */
function buildGaugeRow(axes) {
  // Pick 4 most diagnostic axes
  const picks = axes.slice(0, 4);
  return `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:16px;">
    ${picks.map(ax => `
      <div style="text-align:center;background:#fff;border:1px solid #ddd6c8;padding:12px 8px;">
        ${buildGaugeChart(ax.score, ax.label, ax.score >= 65 ? '#27594a' : ax.score >= 40 ? '#c8922a' : '#b83828', ax.note || '')}
      </div>`).join('')}
  </div>`;
}

/** Horizontal waterfall bar — show hidden loss breakdown */
function buildLossWaterfall(rev, matMargin, matChurn, matUpsell) {
  if (!rev || rev <= 0) return '';
  const total = matMargin + matChurn + matUpsell;
  const maxV = Math.max(rev, total + 10);
  const W = 300, barH = 28, gap = 10;
  const items = [
    { label: 'Doanh thu', val: rev, color: '#27594a', type: 'start' },
    { label: 'Biên thấp', val: -matMargin, color: '#b83828', type: 'loss' },
    { label: 'Khách rời', val: -matChurn, color: '#c8922a', type: 'loss' },
    { label: 'Bỏ qua upsell', val: -matUpsell, color: '#8b3a2a', type: 'loss' },
    { label: 'Còn lại', val: rev - total, color: '#18355a', type: 'end' },
  ];
  let offset = 0;
  const bars = items.map((item, i) => {
    const w = Math.abs(item.val) / maxV * W;
    const x = item.type === 'start' ? 0 : item.type === 'loss' ? offset - w : offset;
    const y = i * (barH + gap);
    if (item.type === 'start') offset = w;
    else if (item.type === 'loss') offset -= w;
    const numLabel = item.val > 0 ? `+${item.val}tr` : `${item.val}tr`;
    return `
      <rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${barH}" fill="${item.color}" rx="2" opacity="${item.type==='loss'?0.85:1}"/>
      <text x="${(x + w + 4).toFixed(1)}" y="${y + barH/2 + 4}" font-family="sans-serif" font-size="10" font-weight="700" fill="${item.color}">${numLabel}tr</text>
      <text x="${Math.max(2, x - 2).toFixed(1)}" y="${y + barH/2 + 4}" font-family="sans-serif" font-size="9" fill="#fff" text-anchor="${x < 30 ? 'start' : 'end'}">${item.label}</text>`;
  }).join('');

  const totalH = items.length * (barH + gap);
  return `<div style="margin-bottom:16px;">
    <div style="font-size:13px;font-weight:700;color:#b83828;margin-bottom:8px;">💸 Phân tích dòng tiền đang rò rỉ mỗi tháng</div>
    <svg viewBox="0 0 ${W + 80} ${totalH}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:420px;height:auto;">
      ${bars}
    </svg>
    <div style="font-size:12px;color:#7a7060;margin-top:6px;">Tổng đang mất: <strong style="color:#b83828;">~${total}tr/tháng</strong> = <strong style="color:#b83828;">~${total*12}tr/năm</strong></div>
  </div>`;
}

/** Risk timeline SVG — 3 milestones on a line */
function buildRiskTimeline(risk3, risk6, risk12) {
  if (!risk3) return '';
  const W = 500, H = 100;
  const points = [
    { x: 80,  label: '3 tháng', color: '#c8922a', text: risk3.slice(0, 60) + (risk3.length > 60 ? '...' : '') },
    { x: 250, label: '6 tháng', color: '#e07820', text: risk6 ? risk6.slice(0, 60) + '...' : '' },
    { x: 420, label: '12 tháng', color: '#b83828', text: risk12 ? risk12.slice(0, 60) + '...' : '' },
  ];
  const dotsAndLines = `
    <line x1="80" y1="38" x2="420" y2="38" stroke="#ddd6c8" stroke-width="2" stroke-dasharray="4,3"/>
    ${points.map(p => `
      <circle cx="${p.x}" cy="38" r="8" fill="${p.color}"/>
      <text x="${p.x}" y="22" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="${p.color}">${p.label}</text>
      <text x="${p.x}" y="58" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#555" width="120">
        ${p.text ? p.text.split(' ').slice(0,8).join(' ') + '...' : ''}
      </text>`).join('')}`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:520px;height:auto;margin-bottom:8px;">${dotsAndLines}</svg>`;
}

/** Hand-drawn style SVG illustration — per section type */
function buildSectionIllustration(type) {
  const illustrations = {
    revenue: `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" style="width:80px;height:60px;opacity:0.18;float:right;margin:-8px 0 8px 16px;">
      <path d="M10 50 L10 20 L25 30 L40 10 L55 25 L70 15" fill="none" stroke="#27594a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M65 15 L72 8 M65 15 L72 20" fill="none" stroke="#c8922a" stroke-width="2" stroke-linecap="round"/>
      <circle cx="40" cy="10" r="3" fill="#c8922a"/>
      <circle cx="55" cy="25" r="2.5" fill="#27594a"/>
    </svg>`,
    warning: `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" style="width:80px;height:60px;opacity:0.15;float:right;margin:-8px 0 8px 16px;">
      <path d="M40 8 L70 52 H10 Z" fill="none" stroke="#b83828" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="40" y1="22" x2="40" y2="38" stroke="#b83828" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="40" cy="44" r="2" fill="#b83828"/>
    </svg>`,
    lever: `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" style="width:80px;height:60px;opacity:0.18;float:right;margin:-8px 0 8px 16px;">
      <circle cx="35" cy="40" r="6" fill="none" stroke="#c8922a" stroke-width="2"/>
      <line x1="35" y1="40" x2="35" y2="12" stroke="#c8922a" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M18 40 H52" stroke="#18355a" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M52 30 L70 25 L70 18" fill="none" stroke="#27594a" stroke-width="2" stroke-linecap="round"/>
      <circle cx="70" cy="18" r="3" fill="#27594a"/>
    </svg>`,
    checklist: `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" style="width:80px;height:60px;opacity:0.16;float:right;margin:-8px 0 8px 16px;">
      <rect x="12" y="8" width="40" height="48" rx="3" fill="none" stroke="#18355a" stroke-width="2"/>
      <path d="M20 24 L26 30 L36 18" fill="none" stroke="#27594a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="42" y1="24" x2="46" y2="24" stroke="#ddd" stroke-width="1.5"/>
      <line x1="20" y1="36" x2="46" y2="36" stroke="#ddd6c8" stroke-width="1.5"/>
      <line x1="20" y1="44" x2="46" y2="44" stroke="#ddd6c8" stroke-width="1.5"/>
    </svg>`,
    roadmap: `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" style="width:80px;height:60px;opacity:0.16;float:right;margin:-8px 0 8px 16px;">
      <path d="M10 50 Q40 30 70 10" fill="none" stroke="#c8922a" stroke-width="2" stroke-dasharray="5,3"/>
      <circle cx="10" cy="50" r="4" fill="#b83828"/>
      <circle cx="40" cy="30" r="4" fill="#c8922a"/>
      <circle cx="70" cy="10" r="4" fill="#27594a"/>
      <text x="12" y="58" font-family="sans-serif" font-size="7" fill="#b83828">Hôm nay</text>
      <text x="60" y="8" font-family="sans-serif" font-size="7" fill="#27594a">90 ngày</text>
    </svg>`,
  };
  return illustrations[type] || '';
}

/** Score comparison bar chart — multi-axis horizontal */
function buildScoreBarChart(axes) {
  const H_per = 32, gap = 6;
  const totalH = axes.length * (H_per + gap);
  const W = 240;
  const bars = axes.map((ax, i) => {
    const col = ax.score >= 65 ? '#27594a' : ax.score >= 40 ? '#c8922a' : '#b83828';
    const barW = ax.score / 100 * W;
    const y = i * (H_per + gap);
    return `
      <rect x="0" y="${y}" width="${W}" height="${H_per}" fill="#f8f5f0" rx="2"/>
      <rect x="0" y="${y}" width="${barW.toFixed(1)}" height="${H_per}" fill="${col}" rx="2" opacity="0.85"/>
      <text x="6" y="${y + H_per/2 + 4}" font-family="sans-serif" font-size="11" font-weight="600" fill="${ax.score > 30 ? '#fff' : '#0e1218'}">${ax.label}</text>
      <text x="${W + 4}" y="${y + H_per/2 + 4}" font-family="sans-serif" font-size="11" font-weight="800" fill="${col}">${ax.score}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W + 40} ${totalH}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:320px;height:auto;">${bars}</svg>`;
}

function renderRadarChart() {
  const el = document.getElementById('report-radar');
  if (!el) return;

  const axes = calcRadarScores();
  const avg  = Math.round(axes.reduce((s, a) => s + a.score, 0) / axes.length);
  const label  = avg >= 70 ? '🟢 Sức khỏe tốt' : avg >= 50 ? '🟡 Cần cải thiện' : '🔴 Cần xử lý ngay';
  const urgent = axes.filter(a => a.score < 40);
  const good   = axes.filter(a => a.score >= 65);

  // Financial data for waterfall
  const a = STATE.answers || {};
  const rev    = parseFloat(a.t1_revenue || a.t2_fixed_cost || 0) || 0;
  const profit = parseFloat(a.t1_profit  || 0) || 0;
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;
  const chuanNganh = 28;
  const matMargin  = margin < chuanNganh && rev > 0 ? Math.round(rev * (chuanNganh - margin) / 100) : 0;
  const matChurn   = rev > 0 ? Math.round(rev * 0.13) : 0;
  const matUpsell  = rev > 0 ? Math.round(rev * 0.15) : 0;

  el.innerHTML = `
    <div style="margin-bottom:16px;">

      <!-- HEALTH OVERVIEW HEADER -->
      <div style="background:linear-gradient(135deg,#0e1218,#18355a);padding:16px 18px;margin-bottom:12px;display:flex;flex-direction:column;gap:10px;">
        <div>
          <div style="font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:700;color:#fff;margin-bottom:4px;">Bản đồ sức khỏe doanh nghiệp</div>
          <div style="font-size:13px;color:rgba(255,255,255,0.6);">${label} · Điểm tổng thể: <strong style="color:#e8b84b;">${avg}/100</strong></div>
        </div>
        <div style="display:flex;gap:16px;font-size:12px;">
          ${urgent.length > 0 ? `<div style="color:#f5c6c6;">🔴 Cần xử lý ngay: <strong>${urgent.map(a=>a.label).join(', ')}</strong></div>` : ''}
          ${good.length > 0 ? `<div style="color:#b8dcc8;">🟢 Đang tốt: <strong>${good.map(a=>a.label).join(', ')}</strong></div>` : ''}
        </div>
      </div>

      <!-- GAUGE ROW -->
      ${buildGaugeRow(axes)}

      <!-- RADAR + BARS -->
      <div style="display:grid;grid-template-columns:1fr;gap:12px;align-items:start;margin-bottom:12px;">
        <div style="background:#fff;border:1px solid #ddd6c8;padding:16px;">
          <div style="font-size:12px;font-weight:700;color:#7a7060;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:10px;">Bản đồ radar</div>
          ${buildRadarChart(axes)}
        </div>
        <div style="background:#fff;border:1px solid #ddd6c8;padding:16px;">
          <div style="font-size:12px;font-weight:700;color:#7a7060;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:10px;">Điểm từng mảng</div>
          ${buildScoreBarChart(axes)}
        </div>
      </div>

      <!-- WATERFALL LOSS CHART (only if we have revenue data) -->
      ${rev > 0 ? `
      <div style="background:#fff;border:1px solid #ddd6c8;padding:16px;margin-bottom:12px;">
        ${buildLossWaterfall(rev, matMargin, matChurn, matUpsell)}
      </div>` : ''}

      <!-- FOOTNOTE -->
      <div style="padding:10px 14px;background:#f8f5f0;border-left:3px solid #c8922a;font-size:12px;color:#7a7060;">
        Điểm số tính từ câu trả lời thực tế. <strong style="color:#b83828;">Dưới 40</strong> = đang chảy máu tiền. <strong style="color:#c8922a;">40–65</strong> = có thể cải thiện ngay. <strong style="color:#27594a;">Trên 65</strong> = đang tốt, tập trung nhân rộng.
      </div>
    </div>`;
}
function renderReport(tier, aiText) {
  // Safety wrapper — never crash on report rendering
  if (!aiText || typeof aiText !== 'string') {
    console.error('[AHAYTA] renderReport called with invalid aiText:', typeof aiText);
    aiText = fallbackAnalysis(tier); // regenerate safely
  }
  const a = STATE.answers;
  const name = (a.t1_name || a.t1_bizname || a.t3_intro || 'bạn')
    .split(/[—–]/)[0].trim().split(' ').slice(0, 4).join(' ');

  document.getElementById('rh-h1').textContent = `AHAYTA — Báo cáo chẩn đoán của ${name}`;
  document.getElementById('rh-sub').textContent = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  }) + ` · Tầng ${tier} · AHAYTA — Chẩn Đoán Thực Chiến`;

  // Render score cards
  const scores = calcAllScores();
  STATE.latestScores = scores;
  document.getElementById('scores-grid').innerHTML = scores.map((s, i) => `
    <div class="score-card" style="--sc:${s.color}">
      <style>.score-card:nth-child(${i+1})::before{background:${s.color}}</style>
      <div class="sc-domain">${s.domain}</div>
      <div class="sc-score" style="color:${s.color}">${s.score}</div>
      <div class="sc-label">${s.label}</div>
      <div class="sc-bar"><div class="sc-fill" style="background:${s.color};width:0%" id="sf_${s.k}"></div></div>
    </div>`
  ).join('');
  // Radar chart — after scores load
  setTimeout(() => renderRadarChart(), 100);

  setTimeout(() => scores.forEach(s => {
    const el = document.getElementById('sf_' + s.k);
    if (el) el.style.width = s.score + '%';
  }), 300);

  // Main AI analysis — show ONLY the Executive Diagnosis (free section)
  // Strategic Levers, Quick Wins, PDCA, Roadmap are LOCKED (shown only after email/payment)
  const execDiag = (function() {
    const si = aiText.indexOf('EXECUTIVE DIAGNOSIS:');
    if (si === -1) return aiText.split('\n').slice(0,6).join('\n'); // fallback: first 6 lines
    const nextKeys = ['ROOT CAUSE:','HIDDEN LOSS:','RISK TIMELINE:','STRATEGIC LEVERS:'];
    let ei = aiText.length;
    for (const nk of nextKeys) {
      const ni = aiText.indexOf(nk, si + 20);
      if (ni !== -1 && ni < ei) ei = ni;
    }
    return aiText.slice(si + 'EXECUTIVE DIAGNOSIS:'.length, ei).trim();
  })();
  document.getElementById('ab-content').textContent = execDiag;

  // Insight cards
  const { opps, warns } = parseAIText(aiText);
  document.getElementById('insights-grid').innerHTML = [
    ...opps.map((o, i) => `<div class="insight-card" data-n="${i + 1}"><div class="ic-type ic-opp">⚡ Cơ hội ${i + 1}</div><div class="ic-txt">${o}</div></div>`),
    ...warns.map((w, i) => `<div class="insight-card" data-n="${i + 1}"><div class="ic-type ic-warn">⚠️ Cảnh báo ${i + 1}</div><div class="ic-txt">${w}</div></div>`),
  ].join('');

  // Set up gating logic
  buildReportGate(tier, aiText);
  updateDashboard();
  showScreen('s-report');
  setupReadingTracker(tier);

  // T3 not paid: show restart button so user can retake quiz with updated answers
  if (tier === 3 && !STATE.paidTiers.includes(3)) {
    setTimeout(() => {
      if (!document.getElementById('restart-quiz-btn')) {
        const btn = document.createElement('button');
        btn.id = 'restart-quiz-btn';
        btn.textContent = '↺ Làm lại bộ câu hỏi Tầng 3';
        btn.style.cssText = 'display:block;margin:8px auto 16px;padding:8px 20px;border:1px solid #ddd6c8;background:transparent;color:#7a7060;font-size:14px;cursor:pointer;border-radius:2px;';
        btn.onclick = () => {
          STATE.completedTiers = STATE.completedTiers.filter(t => t !== 3);
          STATE.reportData = null; STATE.savedTier = null;
          STATE.answers = {}; STATE.currentQ = 0;
          saveToStorage(); beginQuiz(3);
        };
        const sub = document.getElementById('rh-sub');
        if (sub) sub.insertAdjacentElement('afterend', btn);
      }
    }, 400);
  }
}

/** Decide what to show based on email/payment state */
function buildReportGate(tier, aiText) {
  // ── FREE PART (always visible) ───────────────────────────
  // Contains: Executive Diagnosis, Root Cause, Risk Timeline, Hidden Loss preview
  // Does NOT contain: Strategic Levers, Quick Wins, PDCA, Roadmap
  document.getElementById('report-free-section').innerHTML = buildFreeSection(aiText, tier);

  const isPaid = STATE.paidTiers.includes(tier);
  const hasEmail = STATE.emailCaptured;

  if (tier === 1) {
    // T1: FREE section always visible (Diagnosis, Root Cause, Hidden Loss, Risk)
    // LOCKED section (Strategic Levers, Quick Wins, PDCA, Roadmap) requires email
    // Email submission → instant unlock, no payment needed for T1
    if (hasEmail) showFullReport(aiText, tier);
    else showEmailGate(tier, aiText);
  } else {
    // T2/T3: CORRECT FLOW
    // 1. If already paid → show full report immediately
    // 2. If email captured but NOT paid → show locked preview (blurred)
    //    Paywall (QR + price) reveals when user SCROLLS to 50% via setupReadingTracker
    // 3. If no email → email gate first, then step 2
    if (isPaid) {
      showFullReport(aiText, tier);
    } else if (hasEmail) {
      // Show blurred locked content — paywall overlay triggers at 50% scroll
      // ── LOCKED PART (blurred until payment) ─────────────
      // Contains: Strategic Levers, Quick Wins, PDCA, Roadmap
      showLockedPreview(tier, aiText);
    } else {
      showEmailGate(tier, aiText);
    }
  }
}

/**
 * buildFreeSection — FREE part of report (no email/payment needed)
 *
 * ── FREE CONTENT (visible to all) ────────────────────────
 * - Executive Diagnosis
 * - Root Cause
 * - Hidden Loss (opening only)
 * - Risk Timeline (first item only, rest teased)
 * ── NOT included here (locked) ───────────────────────────
 * - Strategic Levers (FULL)
 * - Quick Wins (FULL)
 * - Action Plan PDCA
 * - Roadmap 30-60-90
 * ─────────────────────────────────────────────────────────
 */
function buildFreeSection(aiText, tier) {
  const extractSection = (key, nextKeys) => {
    const si = aiText.indexOf(key + ':');
    if (si === -1) return '';
    let ei = aiText.length;
    for (const nk of nextKeys) {
      const ni = aiText.indexOf(nk + ':', si + 5);
      if (ni !== -1 && ni < ei) ei = ni;
    }
    return aiText.slice(si + key.length + 1, ei).trim();
  };

  const rootCause   = extractSection('ROOT CAUSE',   ['HIDDEN LOSS','RISK TIMELINE','STRATEGIC LEVERS','QUICK WINS']);
  const hiddenLoss  = extractSection('HIDDEN LOSS',  ['RISK TIMELINE','STRATEGIC LEVERS','QUICK WINS']);
  const riskTimeline= extractSection('RISK TIMELINE',['STRATEGIC LEVERS','QUICK WINS','ACTION PLAN']);

  // Revenue data — for "0tr" guard
  const a = STATE.answers || {};
  const rev = parseFloat(a.t1_revenue || a.t3_current_revenue || 0) || 0;
  const hasRevData = rev > 0;

  // Split risk into 3-month only
  const riskLines = riskTimeline ? riskTimeline.split('\n').filter(l => l.trim()) : [];
  const sixIdx = riskLines.findIndex((l,i) => i > 0 && l.includes('6 tháng'));
  const riskFirst = sixIdx > 0 ? riskLines.slice(0, sixIdx) : riskLines.slice(0, 1);
  const hasMoreRisk = riskTimeline && riskLines.length > 1;

  let html = '';

  // ── ROOT CAUSE: paragraphs with clear separation ──────────
  if (rootCause) {
    const paras = rootCause.split('\n').filter(l => l.trim());
    const parasHtml = paras.map(p => {
      const trimmed = p.trim();
      if (!trimmed) return '';
      // Tầng labels get bold color
      if (trimmed.startsWith('Tầng') || trimmed.startsWith('- Tầng')) {
        return `<div style="margin-bottom:14px;padding:12px 16px;background:#f0f7f4;border-left:3px solid #27594a;font-size:20px;line-height:1.75;">${trimmed}</div>`;
      }
      return `<p style="font-size:20px;line-height:1.9;margin-bottom:14px;color:#2a2a2a;">${trimmed}</p>`;
    }).join('');
    html += `<div class="analysis-box" style="border-top-color:#27594a;margin-bottom:20px;">
      <div class="ab-title">🔬 Nguyên Nhân Gốc Rễ</div>
      <div>${parasHtml}</div>
    </div>`;
  }

  // ── HIDDEN LOSS: loss cards (not raw text) ─────────────────
  if (hiddenLoss) {
    // Parse loss lines
    const lossLines = hiddenLoss.split('\n').filter(l => l.trim());

    // Check if all amounts are 0 (no revenue data entered)
    const allZero = !hasRevData || lossLines.every(l => l.includes('~0tr') || l.includes(': 0tr'));

    if (allZero && !hasRevData) {
      // No revenue data — show prompt to enter data
      html += `<div class="analysis-box" style="border-top-color:#b83828;margin-bottom:20px;">
        <div class="ab-title">💸 Tiền Đang Mất Mỗi Tháng</div>
        <div style="padding:20px;text-align:center;background:#fff8f8;border:1px dashed #b83828;border-radius:4px;">
          <div style="font-size:40px;margin-bottom:8px;">📊</div>
          <div style="font-size:19px;font-weight:700;color:#b83828;margin-bottom:8px;">Cần thêm dữ liệu doanh thu</div>
          <div style="font-size:17px;color:#7a7060;line-height:1.7;">Điền doanh thu và lợi nhuận vào Tầng 2 hoặc Tầng 3<br>để AHAYTA tính chính xác tiền bạn đang mất mỗi tháng.</div>
        </div>
      </div>`;
    } else {
      // Build loss cards from lines
      const lossCardIcons = ['📉','👋','💡'];
      const lossCards = lossLines.filter(l => l.startsWith('-') || l.includes('tr/tháng')).map((l, i) => {
        const amtMatch = l.match(/~?(\d+(?:\.\d+)?)tr/);
        const amt = amtMatch ? amtMatch[1] + 'tr' : '?';
        const label = l.replace(/^[-–•]\s*/, '').replace(/~?\d+(?:\.\d+)?tr\/tháng/, '').replace(/:\s*/, '').trim();
        return `<div class="loss-card">
          <div class="loss-amount">~${amt}<br><span style="font-size:13px;font-weight:400;color:#aaa;">/tháng</span></div>
          <div class="loss-label">${lossCardIcons[i%3] || '💰'} ${label}</div>
        </div>`;
      });

      // Total line
      const totalMatch = hiddenLoss.match(/Tổng cộng:.*?~(\d+)tr\/tháng.*?~(\d+)tr\/năm/);
      const totalHtml = totalMatch
        ? `<div style="margin-top:16px;padding:16px 18px;background:#b83828;color:#fff;border-radius:4px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div style="font-size:18px;">Tổng đang mất mỗi tháng</div>
            <div style="font-size:28px;font-weight:900;">~${totalMatch[1]}tr</div>
          </div>
          <div style="text-align:right;font-size:14px;color:#7a7060;margin-top:6px;">= ~${totalMatch[2]}tr/năm đang để rơi</div>`
        : '';

      // Summary text (non-list lines)
      const summaryLines = lossLines.filter(l => !l.startsWith('-') && !l.startsWith('Tổng'));
      const summaryHtml = summaryLines.map(l =>
        `<p style="font-size:18px;color:#555;line-height:1.75;margin-bottom:10px;">${l}</p>`
      ).join('');

      html += `<div class="analysis-box" style="border-top-color:#b83828;margin-bottom:20px;">
        <div class="ab-title">💸 Tiền Đang Mất Mỗi Tháng</div>
        ${summaryHtml}
        ${lossCards.join('')}
        ${totalHtml}
      </div>`;
    }
  }

  // ── RISK TIMELINE: timeline items, visual ─────────────────
  if (riskFirst.length > 0) {
    const timelineItems = riskFirst.map((l, i) => {
      const cleaned = l.replace(/^[-–•]\s*/, '').replace(/^3 tháng[^:]*:\s*/, '').trim();
      return `<div class="report-timeline-item">
        <div class="report-timeline-dot" style="background:#c8922a;">3<br><span style="font-size:9px;font-weight:400;">tháng</span></div>
        <div class="report-timeline-content">
          <div class="report-timeline-label" style="color:#c8922a;">Nếu không thay đổi trong 3 tháng</div>
          <div>${cleaned}</div>
        </div>
      </div>`;
    }).join('');

    html += `<div class="analysis-box" style="border-top-color:#c8922a;margin-bottom:20px;">
      <div class="ab-title">⏰ Rủi Ro Theo Thời Gian</div>
      ${timelineItems}
      ${hasMoreRisk ? `<div style="margin-top:14px;padding:12px 16px;background:rgba(200,146,42,0.08);border:1px dashed #c8922a;font-size:15px;color:#c8922a;border-radius:4px;">🔒 Mở khóa để xem điều gì xảy ra sau 6 tháng và 12 tháng nếu không thay đổi</div>` : ''}
    </div>`;
  }

  return html;
}

/**
 * showLockedPreview — Shows blurred premium content.
 * The paywall overlay (QR + price) only reveals when user scrolls to 50%.
 * Called for T2/T3 after email captured but before payment.
 *
 * ── PAYWALL TRIGGER: setupReadingTracker → at 50% → triggerPaywallOverlay() ──
 */
function showLockedPreview(tier, aiText) {
  // ── TEASER (no price, no QR yet) ─────────────────────────
  // Shows blurred content + value preview of what's locked
  // Actual paywall (QR + price) appears at 50% scroll via triggerPaywallOverlay()
  document.getElementById('report-locked-content').innerHTML = buildPreview(tier);
  document.getElementById('report-gate-card').innerHTML = buildPaywallTeaser(tier);
  document.getElementById('report-gate-wrap').style.display = 'block';
  document.getElementById('report-unlocked').style.display = 'none';
}

/**
 * buildPaywallTeaser — Shown immediately in the locked section (NO price, NO QR)
 * Just shows WHAT they'll get, creating desire before the hard paywall at 50%
 */
function buildPaywallTeaser(tier) {
  // Shown BEFORE paywall — no price, just what's coming
  // Price + QR appear only when triggerPaywallOverlay() fires at 50% scroll
  const sections = [
    { icon: '⚡', title: 'Đòn Bẩy Tăng Trưởng Chiến Lược', desc: '3 đòn bẩy cụ thể cho doanh nghiệp này — từng bước + chỉ số theo dõi + kết quả kỳ vọng' },
    { icon: '🚀', title: 'Hành Động Ngay Tuần Này', desc: 'Việc làm được ngay trong 7 ngày — không cần đầu tư lớn, kết quả đo được trong tháng này' },
    { icon: '📋', title: 'Kế Hoạch Triển Khai', desc: 'Kế hoạch - Triển khai - Kiểm tra - Điều chỉnh với mục tiêu cụ thể, chỉ số hàng tuần' },
    { icon: '🗺️', title: 'Lộ Trình 30–60–90 Ngày', desc: 'Các mốc đo được theo thời gian — biết mình cần đạt gì ở mỗi giai đoạn' },
  ];

  const tierPrice = tier === 3
    ? (STATE.paidTiers.includes(2) ? window.CONFIG?.prices?.tier3_upgrade : window.CONFIG?.prices?.tier3) || 7500000
    : window.CONFIG?.prices?.tier2 || 499000;
  const tierPriceFmt = tierPrice.toLocaleString('vi-VN') + 'đ';

  return `
    <div style="padding:8px 0 16px;text-align:left;">
      <div style="font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:700;color:#0e1218;margin-bottom:12px;line-height:1.3;">
        4 phần quan trọng đang bị khóa:
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
        ${sections.map(s => `
          <div style="background:#fff;border:1px solid #ddd6c8;padding:12px 14px;border-left:3px solid #c8922a;">
            <div style="font-size:17px;margin-bottom:4px;">${s.icon} <strong style="font-size:14px;">${s.title}</strong></div>
            <div style="font-size:12px;color:#7a7060;line-height:1.5;">${s.desc}</div>
          </div>`).join('')}
      </div>
      <div style="background:#0e1218;padding:20px;border-radius:4px;text-align:center;">
        <div style="font-size:32px;font-weight:900;color:#e8b84b;margin-bottom:4px;">${tierPriceFmt}</div>
        <div style="font-size:14px;color:rgba(255,255,255,0.6);margin-bottom:16px;">Mở khóa toàn bộ báo cáo</div>
        <button onclick="triggerPaywallOverlay(${tier})"
          style="width:100%;padding:16px;border:none;border-radius:4px;background:#c8922a;color:#0e1218;font-size:20px;font-weight:800;cursor:pointer;">
          🔓 Mở Khóa Ngay →
        </button>
        <div style="font-size:12px;color:rgba(255,255,255,0.3);margin-top:10px;">Chuyển khoản MB Bank · Mở ngay sau xác nhận</div>
      </div>
    </div>`;
}

function showEmailGate(tier, aiText) {
  document.getElementById('report-locked-content').innerHTML = buildPreview(tier);
  const t1LockedLabel = tier === 1
    ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;text-align:left;">
        <div style="background:#fff;border:1px solid #ddd6c8;padding:10px 12px;border-left:3px solid #27594a;font-size:13px;"><strong style="color:#27594a;">⚡ Đòn Bẩy Tăng Trưởng Quan Trọng</strong><br><span style="color:#7a7060;">3 cách tăng doanh thu không cần thêm khách mới</span></div>
        <div style="background:#fff;border:1px solid #ddd6c8;padding:10px 12px;border-left:3px solid #c8922a;font-size:13px;"><strong style="color:#c8922a;">🚀 Việc Làm Ngay — Có Tiền Nhanh</strong><br><span style="color:#7a7060;">Làm ngay tuần này, thấy kết quả trong tháng này</span></div>
        <div style="background:#fff;border:1px solid #ddd6c8;padding:10px 12px;border-left:3px solid #18355a;font-size:13px;"><strong style="color:#18355a;">📋 Cầm Tay Chỉ Việc</strong><br><span style="color:#7a7060;">Từng bước cụ thể — không biết gì cũng làm được</span></div>
        <div style="background:#fff;border:1px solid #ddd6c8;padding:10px 12px;border-left:3px solid #8b3a2a;font-size:13px;"><strong style="color:#8b3a2a;">🗺️ Lộ Trình 30-60-90 Ngày</strong><br><span style="color:#7a7060;">Tuần này làm gì, tháng sau đạt gì — rõ từng bước</span></div>
      </div>`
    : '';
  document.getElementById('report-gate-card').innerHTML = `
    <div class="rgc-tag" style="margin-bottom:10px;">🔒 PHẦN NÀY CẦN EMAIL ĐỂ MỞ KHÓA</div>
    <div class="rgc-h" style="font-size:22px;margin-bottom:8px;">Nhập email — Nhận ngay kế hoạch làm là ra kết quả</div>
    ${t1LockedLabel}
    <div style="font-size:13px;color:#7a7060;margin-bottom:12px;">✅ Miễn phí · Mở ngay · Không spam · Tải PDF về máy</div>
    <input type="text" id="inline-name" class="inp-text" style="font-size:19px;padding:14px 16px;margin-bottom:8px;width:100%;border:2px solid #ddd6c8;border-radius:2px;outline:none;" placeholder="Họ và tên của bạn" onkeydown="if(event.key==='Enter')document.getElementById('inline-email').focus()">
    <div style="display:flex;gap:10px;margin-bottom:8px;">
      <input type="email" id="inline-email" class="inp-text" style="flex:1;font-size:19px;padding:14px 16px;border:2px solid #ddd6c8;border-radius:2px;outline:none;" placeholder="email@example.com" onkeydown="if(event.key==='Enter')inlineEmailSubmit(${tier})">
      <button onclick="inlineEmailSubmit(${tier})" style="padding:14px 22px;border:none;border-radius:2px;background:#c8922a;color:#0e1218;font-size:17px;font-weight:700;cursor:pointer;white-space:nowrap;transition:all 0.2s;">Mở ngay →</button>
    </div>
    <div id="inline-email-err" style="font-size:13px;color:#b83828;display:none;margin-bottom:8px;">Vui lòng nhập họ tên và email hợp lệ</div>`;
  document.getElementById('report-gate-wrap').style.display = 'block';
  document.getElementById('report-unlocked').style.display = 'none';
}

function showPaywallGate(tier, aiText) {
  // ── PAYWALL (QR + price) — shown ONLY at 50% scroll ──────
  // Never shown before user reads the free section
  const isPaid2 = STATE.paidTiers.includes(2);
  const amount = (tier === 3 && isPaid2)
    ? window.CONFIG.prices.tier3_upgrade
    : window.CONFIG.prices[`tier${tier}`];
  const amtFmt = amount.toLocaleString('vi-VN') + 'đ';

  // Get QR src from the embedded image in the paywall screen
  const qrEl = document.getElementById('qr-image');
  const qrSrc = qrEl ? qrEl.src : '';

  // Generate unique transfer reference per user
  const userId = (STATE.user?.email || '').split('@')[0]?.toUpperCase()?.slice(0, 8)
    || 'USER' + Math.floor(Math.random() * 9999);
  const ref = `AHAYTA T${tier} ${userId}`;

  // ── T2 paywall content ────────────────────────────────────
  const t2Content = `
    <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#c8922a;margin-bottom:12px;">TẦNG 2 — CHẨN ĐOÁN CHUYÊN SÂU · 499.000đ</div>
    <div style="font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:700;color:#0e1218;line-height:1.2;margin-bottom:12px;">
      Bạn đang đọc phần chẩn đoán.<br>
      <span style="color:#c8922a;">Phần làm ra tiền đang bị khóa.</span>
    </div>
    <div style="background:#fff8f0;border-left:4px solid #c8922a;padding:14px 18px;margin-bottom:16px;font-size:14px;">
      <strong>Mở khóa ngay để nhận:</strong>
      <ul style="list-style:none;padding:0;margin:8px 0 0;line-height:2.2;">
        <li>⚡ 3 đòn bẩy tăng doanh thu — làm được ngay, không cần thêm khách</li>
        <li>🚀 Việc làm ra tiền trong 7 ngày — kết quả đo được ngay tháng này</li>
        <li>📋 Kế hoạch cầm tay chỉ việc — ai làm, làm gì, bao giờ xong</li>
        <li>🗺️ Lộ trình 30-60-90 ngày — biết rõ tháng sau cần đạt gì</li>
        <li>📄 File PDF toàn bộ báo cáo để chia sẻ với đội nhóm</li>
      </ul>
    </div>
    <div style="background:#fff0f0;border:1px solid #f5c6c6;padding:10px 14px;margin-bottom:20px;font-size:13px;color:#b83828;">
      ⚠️ Đọc chẩn đoán mà không có kế hoạch = biết bệnh mà không có thuốc. Đây là điểm 99% doanh nghiệp dừng lại — và không bao giờ thay đổi được.
    </div>`;

  // ── T3 paywall content ────────────────────────────────────
  const t3Upgrade = isPaid2 ? `<div style="background:#e8f4ee;border:1px solid #27594a;padding:10px 14px;margin-bottom:12px;font-size:13px;color:#27594a;">✅ Đã mua Tầng 2 — Chỉ cần trả thêm ${window.CONFIG.prices.tier3_upgrade.toLocaleString('vi-VN')}đ (tổng 7.500.000đ)</div>` : '';
  const t3Content = `
    <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#18355a;margin-bottom:12px;">TẦNG 3 — AUDIT CHIẾN LƯỢC TOÀN DIỆN · ${amtFmt}</div>
    <div style="font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:700;color:#0e1218;line-height:1.2;margin-bottom:12px;">
      Chiến lược sâu nhất — chỉ dành cho<br>
      <span style="color:#18355a;">người thực sự muốn thay đổi hệ thống.</span>
    </div>
    ${t3Upgrade}
    <div style="background:#f0f4ff;border-left:4px solid #18355a;padding:14px 18px;margin-bottom:16px;font-size:14px;">
      <strong>Bao gồm toàn bộ T2 cộng thêm:</strong>
      <ul style="list-style:none;padding:0;margin:8px 0 0;line-height:2.2;">
        <li>🔍 Audit sâu 7 mảng: Marketing, Sales, Vận hành, Tài chính, Nhân sự, Sản phẩm, Quản trị</li>
        <li>💀 Top 5 vấn đề chí mạng + tác động tài chính cụ thể</li>
        <li>✅ Checklist triển khai 15 mục — bắt đầu ngay ngày mai</li>
        <li>📄 PDF báo cáo chiến lược đầy đủ nhất</li>
      </ul>
    </div>
    <div style="background:#e8f0f8;border:1px solid #b8cfe8;padding:14px 18px;margin-bottom:20px;">
      <div style="font-size:14px;font-weight:700;color:#18355a;margin-bottom:6px;">🎯 Bonus Coaching — Chỉ có ở Tầng 3:</div>
      <div style="font-size:14px;color:#18355a;line-height:1.7;">
        <strong>3 buổi × 2 tiếng</strong> coaching trực tiếp 1-1 với<br>
        <strong>Thai Thuong Hoang Huynh</strong><br>
        <span style="font-size:13px;opacity:0.8;">Phân tích dữ liệu thực của doanh nghiệp bạn — không phải lý thuyết chung.</span>
      </div>
    </div>`;

  // ── Payment section (shared T2/T3) ───────────────────────
  const paymentHtml = `
    <div style="display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap;margin-bottom:20px;">
      <div style="flex:0 0 auto;text-align:center;">
        ${qrSrc ? `<img src="${qrSrc}" alt="QR MB Bank" style="width:180px;height:180px;object-fit:contain;border-radius:8px;border:1px solid #ddd6c8;">` : ''}
        <div style="font-size:13px;color:#7a7060;margin-top:6px;font-weight:600;">📱 Quét mã để thanh toán</div>
        <div style="font-size:12px;color:#aaa;">MB Bank</div>
      </div>
      <div style="flex:1;min-width:200px;">
        <div style="font-family:'Cormorant Garamond',serif;font-size:48px;font-weight:700;color:#b83828;line-height:1;margin-bottom:6px;">${amtFmt}</div>
        <div style="font-size:13px;color:#7a7060;margin-bottom:14px;">Chuyển khoản MB Bank · Xác nhận trong giờ hành chính</div>
        <div style="background:#f8f5f0;border:1px solid #ddd6c8;padding:12px;font-size:13px;margin-bottom:14px;border-radius:2px;">
          <div style="font-weight:700;margin-bottom:4px;">STK: <span style="font-family:monospace;color:#c8922a;">${window.CONFIG.bank.number}</span></div>
          <div style="font-weight:700;margin-bottom:4px;">Tên: <span style="font-family:monospace;">${window.CONFIG.bank.owner}</span></div>
          <div style="font-weight:700;">Nội dung: <span style="font-family:monospace;color:#c8922a;" id="pw-ref-inline-${tier}">${ref}</span></div>
        </div>
      </div>
    </div>
    <button class="rgc-btn rgc-btn-gold" onclick="showPaywall(${tier})" style="font-size:17px;padding:18px;width:100%;">
      ✅ Tôi đã chuyển khoản — Mở khóa báo cáo →
    </button>
    ${window.CONFIG.DEMO_MODE ? `<button onclick="simulatePayment()" style="width:100%;margin-top:8px;padding:12px;border:1px dashed #c8922a;background:transparent;color:#c8922a;font-size:14px;cursor:pointer;border-radius:2px;">🧪 Test mode — Bỏ qua thanh toán</button>` : ''}
    <div style="font-size:12px;color:#aaa;margin-top:12px;text-align:center;">🔒 Bảo mật · Hoàn tiền 14 ngày nếu không hài lòng</div>`;

  document.getElementById('report-locked-content').innerHTML = buildPreview(tier);
  document.getElementById('report-gate-card').innerHTML =
    (tier === 2 ? t2Content : t3Content) + paymentHtml;
  document.getElementById('report-gate-wrap').style.display = 'block';
  document.getElementById('report-unlocked').style.display = 'none';
}


function buildPreview(tier) {
  // Blurred placeholder — shows the section titles of what's locked
  // T1: Strategic Levers, Quick Wins, PDCA, Roadmap
  // T2/T3: same + T3 extras
  const labels = tier === 3
    ? ['⚡ Đòn Bẩy Tăng Trưởng Quan Trọng', '🚀 Việc Làm Ngay – Có Tiền Nhanh', '📋 Cầm Tay Chỉ Việc – Từng Bước Cụ Thể', '🗺️ Lộ Trình 30-60-90 Ngày', '🔍 Kiểm Toán 7 Mảng Kinh Doanh', '💀 5 Vấn Đề Cốt Lõi Cần Giải Quyết', '✅ 15 Việc Làm Ngay – Cầm Tay Chỉ Việc']
    : ['⚡ Đòn Bẩy Tăng Trưởng Quan Trọng', '🚀 Việc Làm Ngay – Có Tiền Nhanh', '📋 Cầm Tay Chỉ Việc – Từng Bước Cụ Thể', '🗺️ Lộ Trình 30-60-90 Ngày'];

  return labels.map(l => `
    <div style="background:#fff;border:1px solid #ddd6c8;padding:20px 24px;margin-bottom:8px;">
      <div style="font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:700;color:#0e1218;margin-bottom:10px;">${l}</div>
      ${Array(5).fill(0).map(() => `<div style="height:16px;background:#e8e0d0;border-radius:2px;width:${55+Math.random()*40}%;margin-bottom:8px"></div>`).join('')}
    </div>`
  ).join('');
}

function showFullReport(aiText, tier) {
  // Hide gate, show full content — NO screen change, NO reload
  document.getElementById('report-gate-wrap').style.display = 'none';
  const unlocked = document.getElementById('report-unlocked');
  unlocked.style.display = 'block';
  unlocked.innerHTML = buildFullPremiumSections(aiText, tier);
  setTimeout(() => unlocked.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
  buildReportCTA(tier);

  // For T1: show prominent next-step CTA after unlock
  if (tier === 1) {
    // Remove old banner if exists
    const oldBanner = document.getElementById('tier1-next-banner');
    if (oldBanner) oldBanner.remove();

    const banner = document.createElement('div');
    banner.id = 'tier1-next-banner';
    banner.innerHTML = `
      <div style="background:linear-gradient(135deg,#0e1218,#18355a);padding:32px 24px;margin:24px 0;border-radius:4px;text-align:center;">
        <div style="font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:#c8922a;margin-bottom:12px;font-family:monospace;">Bước tiếp theo</div>
        <div style="font-family:'Cormorant Garamond',serif;font-size:clamp(22px,5vw,30px);font-weight:700;color:#fff;line-height:1.3;margin-bottom:12px;">
          Bạn đã biết mình đang mất tiền ở đâu.<br>
          <span style="color:#e8b84b;">Giờ cần biết cách lấy lại.</span>
        </div>
        <div style="font-size:17px;color:rgba(255,255,255,0.6);margin-bottom:24px;">
          Tầng 2 chỉ ra đúng bước cụ thể — ai làm, làm gì, bao giờ xong.
        </div>
        <button onclick="goToNextTier();track('click_cta',{from:'t1_unlock_banner',to:2})"
          style="display:inline-block;padding:18px 40px;border:none;border-radius:4px;background:#c8922a;color:#0e1218;font-size:20px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(200,146,42,0.5);transition:transform 0.15s;"
          onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='none'">
          Bắt đầu Tầng 2 →
        </button>
        <div style="font-size:13px;color:rgba(255,255,255,0.3);margin-top:12px;">499.000đ · Mở khóa sau khi xem báo cáo</div>
      </div>`;

    // Append after unlocked content (not before — let them read first)
    unlocked.appendChild(banner);
  }

  // ── PDF DOWNLOAD (available after full report shown) ─────
  const pdfZone = document.getElementById('pdf-download-zone');
  if (pdfZone) {
    pdfZone.innerHTML = `
      <div style="text-align:center;padding:24px;background:#f8f5f0;border:1px solid #ddd6c8;margin-top:24px;">
        <div style="font-size:15px;font-weight:600;margin-bottom:12px;">📄 Lưu báo cáo của bạn</div>
        <button onclick="downloadReportPDF(${tier})"
          style="display:inline-flex;align-items:center;gap:10px;padding:14px 28px;border:none;border-radius:2px;background:#0e1218;color:#fff;font-size:17px;font-weight:700;cursor:pointer;">
          ⬇️ Tải báo cáo PDF
        </button>
        <div style="font-size:13px;color:#7a7060;margin-top:10px;">PDF đầy đủ phân tích và kế hoạch hành động</div>
      </div>`;
    pdfZone.style.display = 'block';
  }
}


// ── REPORT RENDER HELPERS ────────────────────────────────
// Each function produces structured, readable HTML
// Used by buildFullPremiumSections()

function renderLevers(lines) {
  let html = '';
  let currentLever = null;
  let currentBody = [];

  const flushLever = () => {
    if (!currentLever) return;
    const bodyLines = currentBody.join('\n');
    // Parse sub-fields
    const taiSaoMatch = bodyLines.match(/Tại sao[^:]*:([\s\S]*?)(?:Các bước|Chỉ số|Kết quả|$)/);
    const buocMatch   = bodyLines.match(/Các bước[^:]*:([\s\S]*?)(?:Chỉ số|Kết quả|$)/);
    const chiSoMatch  = bodyLines.match(/Chỉ số[^:]*:([\s\S]*?)(?:Kết quả|$)/);
    const kyVongMatch = bodyLines.match(/Kết quả[^:]*:([\s\S]*?)$/);

    const taiSao = taiSaoMatch ? taiSaoMatch[1].trim() : '';
    const buocRaw = buocMatch ? buocMatch[1].trim() : '';
    const chiSo   = chiSoMatch ? chiSoMatch[1].trim() : '';
    const kyVong  = kyVongMatch ? kyVongMatch[1].trim() : '';

    // Parse steps from arrow-separated or numbered list
    const buocItems = buocRaw.split(/→|\n|\(\d+\)/).map(s=>s.trim()).filter(Boolean);

    html += `<div class="report-lever-block">
      <div class="report-lever-title">⚡ ${currentLever}</div>
      ${taiSao ? `<div style="font-size:19px;line-height:1.8;color:#555;margin-bottom:14px;padding:12px 14px;background:#fff8f0;border-radius:4px;">${taiSao}</div>` : ''}
      ${buocItems.length > 0 ? `
        <div style="font-size:15px;font-weight:700;color:#7a7060;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px;">Các bước thực hiện:</div>
        ${buocItems.map((step, i) => `
          <div class="report-step">
            <div class="report-step-num">${i+1}</div>
            <div style="font-size:19px;line-height:1.7;">${step}</div>
          </div>`).join('')}` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
        ${chiSo ? `<div class="report-kpi-badge">📊 ${chiSo.slice(0,80)}</div>` : ''}
        ${kyVong ? `<div style="background:#e8f4ee;padding:8px 14px;border-radius:4px;font-size:16px;font-weight:700;color:#27594a;margin-top:4px;">🎯 ${kyVong}</div>` : ''}
      </div>
    </div>`;
  };

  lines.forEach(line => {
    const t = line.trim();
    if (t.match(/^Đòn bẩy \d+|^Lever \d+/i)) {
      flushLever();
      currentLever = t.replace(/^Đòn bẩy \d+\s*[—–-]\s*/i, '').replace(/^Lever \d+\s*[—–-]\s*/i, '');
      currentBody = [];
    } else {
      currentBody.push(t);
    }
  });
  flushLever();
  return html || lines.map(l => `<p style="font-size:20px;line-height:1.85;margin-bottom:12px;">${l}</p>`).join('');
}

function renderNumberedList(lines, icon) {
  icon = icon || '▸';
  let num = 0;
  return lines.map(l => {
    const t = l.trim();
    if (!t) return '';
    // Already numbered
    const numMatch = t.match(/^(\d+)[.)]/);
    if (numMatch) {
      num = parseInt(numMatch[1]);
      const text = t.replace(/^\d+[.)\s]+/, '');
      return `<div class="report-step">
        <div class="report-step-num">${num}</div>
        <div style="font-size:19px;line-height:1.75;">${text}</div>
      </div>`;
    }
    if (t.startsWith('-') || t.startsWith('•')) {
      return `<div class="report-bullet">
        <div class="report-bullet-icon">${icon}</div>
        <div style="font-size:19px;line-height:1.75;">${t.replace(/^[-•]\s*/, '')}</div>
      </div>`;
    }
    return `<p style="font-size:20px;line-height:1.85;margin-bottom:12px;">${t}</p>`;
  }).join('');
}

function renderChecklist(lines) {
  let num = 0;
  return lines.map(l => {
    const t = l.trim();
    if (!t) return '';
    const numMatch = t.match(/^(\d+)[.)]/);
    const text = numMatch ? t.replace(/^\d+[.)\s]+/, '') : t.replace(/^[-•]\s*/, '');
    if (numMatch) num = parseInt(numMatch[1]);
    else num++;
    return `<div class="report-check-item" onclick="this.querySelector('.report-check-icon').textContent=this.querySelector('.report-check-icon').textContent==='✓'?'':'✓';this.style.background=this.querySelector('.report-check-icon').textContent?'#e8f4ee':'';">
      <div class="report-check-icon"></div>
      <div><span style="color:#c8922a;font-weight:700;margin-right:6px;">${num}.</span>${text}</div>
    </div>`;
  }).join('');
}

function renderPDCA(lines) {
  const phases = {
    'Kế hoạch': { color: '#18355a', icon: '🎯', label: 'KẾ HOẠCH' },
    'Plan':      { color: '#18355a', icon: '🎯', label: 'KẾ HOẠCH' },
    'Triển khai':{ color: '#27594a', icon: '⚙️', label: 'TRIỂN KHAI' },
    'Do':        { color: '#27594a', icon: '⚙️', label: 'TRIỂN KHAI' },
    'Kiểm tra':  { color: '#c8922a', icon: '📊', label: 'KIỂM TRA' },
    'Check':     { color: '#c8922a', icon: '📊', label: 'KIỂM TRA' },
    'Điều chỉnh':{ color: '#b83828', icon: '🔄', label: 'ĐIỀU CHỈNH' },
    'Act':       { color: '#b83828', icon: '🔄', label: 'ĐIỀU CHỈNH' },
  };
  let currentPhase = null;
  let currentLines = [];
  let html = '';

  const flushPhase = () => {
    if (!currentPhase) return;
    const ph = phases[currentPhase] || { color: '#555', icon: '▸', label: currentPhase.toUpperCase() };
    const content = currentLines.join(' ').trim();
    html += `<div style="margin-bottom:14px;border-left:4px solid ${ph.color};padding:14px 18px;background:#fafafa;">
      <div style="font-size:14px;font-weight:800;color:${ph.color};letter-spacing:0.12em;margin-bottom:8px;">${ph.icon} ${ph.label}</div>
      <div style="font-size:19px;line-height:1.85;">${content}</div>
    </div>`;
  };

  lines.forEach(l => {
    const t = l.trim();
    const phaseKey = Object.keys(phases).find(k => t.startsWith(k + ' —') || t.startsWith(k + ' -') || t.startsWith(k + ':'));
    if (phaseKey) {
      flushPhase();
      currentPhase = phaseKey;
      currentLines = [t.replace(new RegExp('^' + phaseKey + '\\s*[—:\\-]\\s*'), '')];
    } else {
      currentLines.push(t);
    }
  });
  flushPhase();
  return html || renderNumberedList(lines, '▸');
}

function renderRoadmap(lines) {
  const milestones = [
    { match: /30 ngày/i,  color: '#b83828', label: '30 NGÀY' },
    { match: /60 ngày/i,  color: '#c8922a', label: '60 NGÀY' },
    { match: /90 ngày/i,  color: '#27594a', label: '90 NGÀY' },
  ];

  let html = '';
  let i = 0;
  lines.forEach(l => {
    const t = l.trim();
    const ms = milestones.find(m => m.match.test(t));
    if (ms) {
      const content = t.replace(ms.match, '').replace(/^\s*[—:\-]\s*/, '').trim();
      html += `<div class="report-timeline-item">
        <div class="report-timeline-dot" style="background:${ms.color};">
          <span style="font-size:1<span style="font-size:11px;font-weight:800;line-height:1.2;">${ms.label}</span>
        </div>
        <div class="report-timeline-content">
          <div class="report-timeline-label" style="color:${ms.color};">${ms.label}</div>
          <div>${content}</div>
        </div>
      </div>`;
      i++;
    } else if (t && i > 0) {
      html += `<div class="report-bullet" style="margin-left:60px;">
        <div class="report-bullet-icon">✓</div>
        <div>${t.replace(/^[-•]\s*/,'')}</div>
      </div>`;
    }
  });
  return html || renderNumberedList(lines, '📍');
}

// ── END REPORT RENDER HELPERS ────────────────────────────

function renderRichContent(text, sectionKey) {
  if (!text) return '';
  const lines = text.split('\n').filter(l => l.trim());

  if (sectionKey === 'STRATEGIC LEVERS') {
    // Parse lever blocks: "Đòn bẩy N — Title:"
    return renderLevers(lines);
  }
  if (sectionKey === 'QUICK WINS') {
    return renderNumberedList(lines, '🚀');
  }
  if (sectionKey === 'CHECKLIST TRIỂN KHAI') {
    return renderChecklist(lines);
  }
  if (sectionKey === 'ACTION PLAN PDCA') {
    return renderPDCA(lines);
  }
  if (sectionKey === 'ROADMAP') {
    return renderRoadmap(lines);
  }
  // Default: paragraphs with highlight
  return lines.map(l => {
    const t = l.trim();
    if (!t) return '';
    const hl = t
      .replace(/~?(\d+(?:\.\d+)?)tr\/tháng/g, '<strong style="color:#b83828;font-size:1.05em">~$1tr/tháng</strong>')
      .replace(/~(\d+)tr/g, '<strong style="color:#b83828">~$1tr</strong>');
    if (t.startsWith('-') || t.startsWith('•')) {
      return `<div class="report-bullet"><div class="report-bullet-icon">▸</div><div>${hl.replace(/^[-•]\s*/,'')}</div></div>`;
    }
    return `<p style="font-size:20px;line-height:1.85;margin-bottom:14px;">${hl}</p>`;
  }).join('');
}

function buildFullPremiumSections(aiText, tier) {
  // Parse sections from AI text
  // Keys match the structure in buildPrompt/fallbackAnalysis
  // ── LOCKED sections only — FREE sections already shown above in buildFreeSection
  // FREE  (no email needed): Executive Diagnosis, Root Cause, Hidden Loss, Risk Timeline
  // LOCKED (email required): Strategic Levers, Quick Wins, PDCA, Roadmap + T3 extras
  const lockedSections = [
    { key: 'STRATEGIC LEVERS', icon: '⚡', title: 'Đòn Bẩy Tăng Trưởng Quan Trọng',      illus: 'lever',     color: '#c8922a' },
    { key: 'QUICK WINS',       icon: '🚀', title: 'Việc Làm Ngay – Có Tiền Nhanh',        illus: 'checklist', color: '#27594a' },
    { key: 'ACTION PLAN PDCA', icon: '📋', title: 'Cầm Tay Chỉ Việc – Từng Bước Cụ Thể', illus: 'checklist', color: '#18355a' },
    { key: 'ROADMAP',          icon: '🗺️', title: 'Lộ Trình 30-60-90 Ngày',               illus: 'roadmap',   color: '#8b3a2a' },
  ];
  const t3Sections = [
    { key: 'DEEP AUDIT FINDINGS',  icon: '🔍', title: 'Kiểm Toán Chuyên Sâu 7 Mảng',          illus: 'warning',   color: '#18355a' },
    { key: 'TOP 5 CRITICAL ISSUES',icon: '💀', title: '5 Vấn Đề Đang Làm Bạn Mất Tiền',       illus: 'warning',   color: '#b83828' },
    { key: 'CHECKLIST TRIỂN KHAI', icon: '✅', title: 'Danh Sách Triển Khai 15 Mục',           illus: 'checklist', color: '#27594a' },
  ];
  const tierSections = tier === 3 ? [...lockedSections, ...t3Sections] : lockedSections;

  let html = `<div style="margin-bottom:12px;padding:12px 20px;background:#e8f4ee;border-left:4px solid #27594a;"><strong style="color:#27594a;">✅ ✅ Đã mở khóa toàn bộ — Đây là kế hoạch cầm tay chỉ việc của bạn</strong></div>`;

  tierSections.forEach((sec, i) => {
    const nextSec = tierSections[i + 1];
    let content = '';

    const si = aiText.indexOf(sec.key + ':');
    if (si !== -1) {
      // Find end: next section key or end of string
      let ei = aiText.length;
      for (const ns of tierSections.slice(i + 1)) {
        const ni = aiText.indexOf(ns.key + ':', si + 5);
        if (ni !== -1 && ni < ei) ei = ni;
      }
      content = aiText.slice(si + sec.key.length + 1, ei).trim();
    }

    if (!content) content = `Đang phân tích phần "${sec.title}" dựa trên dữ liệu của bạn...`;

    // Special rendering for checklist
    let bodyHtml;
    if (sec.key === 'CHECKLIST TRIỂN KHAI') {
      const items = content.split('\n').filter(l => l.trim() && /^\d+\./.test(l.trim()));
      if (items.length > 0) {
        bodyHtml = `<ul class="checklist">${items.map((item, idx) => `
          <li class="checklist-item" id="cli_${idx}" onclick="toggleCheck(${idx})">
            <div class="check-box" id="chk_${idx}"></div>
            <div><div class="check-txt">${item.replace(/^\d+\.\s*/, '')}</div>
            <div class="check-week">Mục ${idx + 1}</div></div>
          </li>`).join('')}</ul>`;
        STATE.actions = items.map((item, idx) => ({
          id: idx, text: item.replace(/^\d+\.\s*/, ''), done: false, week: 'Tuần 1–4'
        }));
        updateActionBoard();
      } else {
        bodyHtml = `<div class="rs-body-content" style="white-space:pre-wrap">${content}</div>`;
      }
    } else if (sec.key === 'HIDDEN LOSS') {
      // Special: highlight money numbers
      const highlighted = content.replace(/(\d+tr\/tháng|~\d+tr|\d+\.\d+tr|\.\d+tr)/g,
        '<strong style="color:#b83828;font-size:1.1em">$1</strong>');
      bodyHtml = `<div class="rs-body-content" style="white-space:pre-wrap">${highlighted}</div>`;
    } else if (sec.key === 'RISK TIMELINE') {
      // Special: color-code timeline
      const colored = content
        .replace(/3 tháng[^:]*:/g, '<strong style="color:#c8922a">⚠️ 3 tháng không thay đổi:</strong>')
        .replace(/6 tháng[^:]*:/g, '<strong style="color:#b83828">🔴 6 tháng không thay đổi:</strong>')
        .replace(/12 tháng[^:]*:/g, '<strong style="color:#7a0000">💀 12 tháng không thay đổi:</strong>');
      bodyHtml = `<div class="rs-body-content" style="white-space:pre-wrap">${colored}</div>`;
    } else {
      // Rich formatting: bold numbers, color signals, structured bullets

      bodyHtml = `<div class="rs-body-content">${renderRichContent(content, sec.key)}</div>`;
    }

    const isOpen = i < 3; // First 3 sections auto-open
    html += `
      <div class="report-section-wrap">
        <button class="rs-toggle${isOpen ? ' open' : ''}" onclick="toggleSection(this)">
          <span class="rs-icon">${sec.icon}</span>
          <span class="rs-title-txt">${sec.title}</span>
          <span class="rs-chevron">▼</span>
        </button>
        <div class="rs-body${isOpen ? ' open' : ''}">${bodyHtml}</div>
      </div>`;
  });

  return html;
}

function toggleSection(btn) {
  btn.classList.toggle('open');
  btn.nextElementSibling.classList.toggle('open');
}

function toggleCheck(idx) {
  const item = document.getElementById(`cli_${idx}`);
  const chk = document.getElementById(`chk_${idx}`);
  if (!item || !chk) return;
  item.classList.toggle('done');
  chk.textContent = item.classList.contains('done') ? '✓' : '';
  chk.style.background = item.classList.contains('done') ? '#27594a' : '';
  chk.style.borderColor = item.classList.contains('done') ? '#27594a' : '';
  if (STATE.actions[idx]) STATE.actions[idx].done = item.classList.contains('done');
  saveToStorage();
  updateActionBoard();
}


// ═══════════════════════════════════════════════
// REPORT CTA — Tier upgrade prompts
// ═══════════════════════════════════════════════

function buildReportCTA(tier) {
  const zone = document.getElementById('report-cta-zone');
  if (tier === 1) {
    zone.innerHTML = `
      <div style="background:#161d28;padding:72px 24px;margin-top:40px;text-align:center;">
        <div style="font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#c8922a;margin-bottom:24px;">Bạn đã biết mình đang mất tiền ở đâu. Giờ cần biết cách lấy lại.</div>
        <div style="font-family:'Cormorant Garamond',serif;font-size:44px;font-weight:700;color:#fff;line-height:1.1;margin-bottom:12px;">
          Tầng 2 chỉ ra đúng cách làm —<br><em style="color:#e8b84b;font-style:italic">cầm tay chỉ việc, làm là ra kết quả</em>
        </div>
        <div style="font-size:21px;color:rgba(255,255,255,0.5);margin-bottom:40px;max-width:600px;margin-left:auto;margin-right:auto;">
          Chẩn đoán xong rồi. Bước tiếp theo là kế hoạch làm được ngay — từng việc, từng tuần, ai làm, bao giờ xong.
        </div>
        <button onclick="goToNextTier();track('click_cta',{from:'t1_report',to:'t2'})"
          style="display:inline-flex;align-items:center;gap:12px;padding:22px 48px;border:none;border-radius:2px;background:#c8922a;color:#0e1218;font-size:26px;font-weight:700;cursor:pointer;transition:all 0.22s;margin-bottom:16px;">
          ${window.CONFIG.text.cta_tier2}
        </button><br>
        <button onclick="startTierSafely(3);track('click_cta',{from:'t1_report',to:'t3'})"
          style="background:transparent;border:1px solid rgba(255,255,255,0.2);color:rgba(255,255,255,0.6);padding:16px 32px;font-size:17px;font-weight:600;cursor:pointer;border-radius:2px;margin-top:12px;">
          Hoặc: Audit Toàn Diện →
        </button>
      </div>`;
  } else if (tier === 2) {
    const isPaid2 = STATE.paidTiers.includes(2);
    const upgradePrice = window.CONFIG.prices.tier3_upgrade.toLocaleString('vi-VN');
    const fullPrice = window.CONFIG.prices.tier3.toLocaleString('vi-VN');
    zone.innerHTML = `
      <div style="background:#0e1218;padding:0;margin-top:40px;border-top:4px solid #c8922a;">
        <!-- Hook block -->
        <div style="padding:56px 32px 32px;text-align:center;max-width:760px;margin:0 auto;">
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#c8922a;margin-bottom:20px;">
            Chẩn đoán xong — cần kế hoạch cầm tay chỉ việc để làm ngay
          </div>
          <div style="font-family:'Cormorant Garamond',serif;font-size:42px;font-weight:700;color:#fff;line-height:1.15;margin-bottom:16px;">
            Tầng 2 cho bạn lộ trình.<br>
            <em style="color:#e8b84b;font-style:italic;">Tầng 3 audit từng mảng và rebuild hệ thống.</em>
          </div>
          <div style="font-size:18px;color:rgba(255,255,255,0.55);line-height:1.8;margin-bottom:32px;max-width:580px;margin-left:auto;margin-right:auto;">
            Bạn vừa có kế hoạch 90 ngày. Nhưng kế hoạch chỉ hiệu quả khi nền tảng hệ thống đúng.
            Tầng 3 audit 7 mảng kinh doanh, chỉ ra đúng mảng nào đang làm kế hoạch của bạn thất bại
            trước khi bạn bắt đầu.
          </div>
        </div>
        <!-- Value grid -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:#1e2836;margin-bottom:1px;">
          <div style="background:#161d28;padding:24px;text-align:center;">
            <div style="font-size:32px;margin-bottom:8px;">🔍</div>
            <div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:6px;">Audit 7 mảng toàn diện</div>
            <div style="font-size:13px;color:rgba(255,255,255,0.45);">Marketing, Sales, Vận hành, Tài chính, Nhân sự, Sản phẩm, Quản trị — 106 câu, không mảng nào bỏ sót</div>
          </div>
          <div style="background:#161d28;padding:24px;text-align:center;">
            <div style="font-size:32px;margin-bottom:8px;">💀</div>
            <div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:6px;">Top 5 vấn đề chí mạng</div>
            <div style="font-size:13px;color:rgba(255,255,255,0.45);">Xếp hạng theo tác động tài chính — bạn biết chính xác phải giải quyết gì trước</div>
          </div>
          <div style="background:#161d28;padding:24px;text-align:center;">
            <div style="font-size:32px;margin-bottom:8px;">✅</div>
            <div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:6px;">Checklist triển khai 15 mục</div>
            <div style="font-size:13px;color:rgba(255,255,255,0.45);">Bắt đầu làm được ngay ngày mai — không cần phải biết bắt đầu từ đâu</div>
          </div>
        </div>
        <!-- Coaching bonus -->
        <div style="background:linear-gradient(135deg,#18355a,#0f2440);padding:32px;text-align:center;border-top:1px solid rgba(255,255,255,0.08);">
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#e8b84b;margin-bottom:12px;">🎯 Bonus Exclusive — Chỉ có ở Tầng 3</div>
          <div style="font-family:'Cormorant Garamond',serif;font-size:28px;font-weight:700;color:#fff;margin-bottom:8px;">
            3 buổi Coaching trực tiếp 1-1
          </div>
          <div style="font-size:16px;color:rgba(255,255,255,0.7);margin-bottom:6px;">
            Mỗi buổi 2 tiếng · Làm việc trên dữ liệu thực của doanh nghiệp bạn
          </div>
          <div style="font-size:14px;color:rgba(255,255,255,0.45);">
            với Thai Thuong Hoang Huynh · thaithuonghoanghuynh.com
          </div>
        </div>
        <!-- CTA -->
        <div style="padding:32px;text-align:center;">
          <div style="margin-bottom:16px;">
            <span style="font-size:14px;color:rgba(255,255,255,0.5);">Hoàn thành khảo sát Tầng 3 → xem giá sau khi đọc báo cáo</span>
          </div>
          <button onclick="goToNextTier();track('click_cta',{from:'t2_report',to:'t3'})"
            style="display:inline-flex;align-items:center;gap:12px;padding:20px 48px;border:none;border-radius:2px;background:#c8922a;color:#0e1218;font-size:22px;font-weight:700;cursor:pointer;transition:all 0.22s;margin-bottom:12px;">
            Bắt đầu Audit Tầng 3 →
          </button>
          <div style="font-size:13px;color:rgba(255,255,255,0.25);">Sau khi bấm → làm 106 câu hỏi → xem báo cáo → thanh toán để mở khóa full</div>
        </div>
      </div>`;
  } else if (tier === 3) {
    zone.innerHTML = `
      <div style="background:#0e1218;padding:48px 32px;margin-top:40px;text-align:center;border-top:4px solid #27594a;">
        <div style="font-family:'Cormorant Garamond',serif;font-size:36px;font-weight:700;color:#fff;margin-bottom:12px;">
          Bạn đã có bản đồ chiến lược đầy đủ.
        </div>
        <div style="font-size:18px;color:rgba(255,255,255,0.55);max-width:560px;margin:0 auto 32px;">
          Bước tiếp theo: triển khai theo đúng lộ trình. Tải PDF và bắt đầu từ checklist hôm nay.
        </div>
        <div style="font-size:14px;color:rgba(255,255,255,0.3);">Coaching 3 buổi sẽ được liên hệ qua email bạn đã để lại.</div>
      </div>`;
  }
}


// ═══════════════════════════════════════════════
// SCORING
// ═══════════════════════════════════════════════

function calcAllScores() {
  const a = STATE.answers;
  const rev = parseFloat(a.t1_revenue || a.t2_fixed_cost || a.t3_fin_d1 || 0);
  const profit = parseFloat(a.t1_profit || a.t2_break_even || a.t3_fin_d2 || 0);
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;
  const ops = a.t1_ops_level || '';
  const rep = a.t1_repeat_rate || '';
  const mkt = a.t1_ad_dependence || '';
  const ups = a.t2_upsell_system || '';
  const sop = a.t2_sop_level || '';

  const mktScore = mkt.includes('organic') ? 85 : mkt.includes('vẫn') ? 60 : mkt.includes('sụp đổ') ? 20 : 40;
  const salesScore = ups.includes('tốt') ? 80 : ups.includes('thủ công') ? 50 : ups.includes('nhắc') ? 35 : 20;
  const opsScore = ops.includes('tự động') ? 90 : ops.includes('Khá') ? 65 : ops.includes('vài') ? 40 : 20;
  const finScore = Math.min(95, 30 + margin * 1.8);
  const retScore = rep.includes('subscription') || rep.includes('Hàng tháng') ? 90 : rep.includes('50%') ? 65 : rep.includes('30–40') ? 45 : 25;
  const hrScore = a.t2_dependency?.includes('100%') ? 30 : a.t2_dependency?.includes('nghiêm trọng') ? 45 : 65;
  const sysScore = sop.includes('đầy đủ') ? 85 : sop.includes('nhưng') ? 55 : sop.includes('vài') ? 40 : 20;

  return [
    { k: 'mkt',   domain: 'Marketing',    score: mktScore,            color: '#c8922a', label: mktScore   >= 70 ? 'Tốt' : mktScore   >= 50 ? 'Cần cải thiện' : 'Yếu' },
    { k: 'sales', domain: 'Sales',        score: salesScore,          color: '#27594a', label: salesScore >= 70 ? 'Tốt' : salesScore >= 50 ? 'Cần cải thiện' : 'Yếu' },
    { k: 'ops',   domain: 'Vận hành',     score: opsScore,            color: '#18355a', label: opsScore   >= 70 ? 'Tốt' : opsScore   >= 50 ? 'Cần cải thiện' : 'Yếu' },
    { k: 'fin',   domain: 'Tài chính',    score: Math.round(finScore),color: '#8b3a2a', label: finScore   >= 60 ? 'Khỏe': finScore   >= 40 ? 'Ổn'            : 'Cần xử lý' },
    { k: 'ret',   domain: 'Giữ chân KH',  score: retScore,            color: '#5a3a8a', label: retScore   >= 70 ? 'Tốt' : retScore   >= 45 ? 'Trung bình'    : 'Yếu' },
    { k: 'hr',    domain: 'Nhân sự',      score: hrScore,             color: '#2a6048', label: hrScore    >= 70 ? 'Ổn định': hrScore >= 50 ? 'Cần chú ý'     : 'Rủi ro' },
    { k: 'sys',   domain: 'Hệ thống',     score: sysScore,            color: '#6b4a9a', label: sysScore   >= 70 ? 'Bài bản': sysScore >= 50 ? 'Đang xây'     : 'Thiếu' },
  ];
}

function calcOverallScore() {
  const scores = calcAllScores();
  return Math.round(scores.reduce((s, c) => s + c.score, 0) / scores.length);
}

function parseAIText(text) {
  const opps = [], warns = [];
  text.split('\n').forEach(line => {
    if (/^CƠ HỘI \d+:/i.test(line.trim())) opps.push(line.replace(/^CƠ HỘI \d+:\s*/i, '').trim());
    if (/^CẢNH BÁO \d+:/i.test(line.trim())) warns.push(line.replace(/^CẢNH BÁO \d+:\s*/i, '').trim());
  });
  return { opps, warns };
}


// ═══════════════════════════════════════════════
// READING PROGRESS + SMART CTA
// ═══════════════════════════════════════════════

function setupReadingTracker(tier) {
  const tracked = { 30: false, 50: false, 80: false, 100: false };
  const fn = () => {
    const d = document.documentElement.scrollHeight - window.innerHeight;
    const pct = d > 0 ? Math.round((window.scrollY / d) * 100) : 0;
    const progEl = document.getElementById('reading-prog');
    if (progEl) progEl.style.width = pct + '%';
    STATE.readingPct = pct;
    for (const [m, done] of Object.entries(tracked)) {
      if (!done && pct >= parseInt(m)) {
        tracked[m] = true;
        track(`view_report_${m}`, { tier, pct: m });
        // ── PAYWALL TRIGGER: at 50% for T2/T3 ────────────────
        // This is the ONLY place QR + price + payment button appears
        if (parseInt(m) === 50 && tier >= 2 && !STATE.paidTiers.includes(tier)) {
          triggerPaywallOverlay(tier);
        }
        updateSmartCTA(parseInt(m), tier);
      }
    }
  };
  _scrollListeners.push(fn);
  window.addEventListener('scroll', fn, { passive: true });
  // Check immediately AND handle short reports
  setTimeout(() => {
    fn(); // normal check
    // If page is very short, trigger paywall directly after 2s
    const d = document.documentElement.scrollHeight - window.innerHeight;
    if (tier >= 2 && d < 300 && !STATE.paidTiers.includes(tier) && STATE.emailCaptured) {
      setTimeout(() => triggerPaywallOverlay(tier), 2000);
    }
  }, 500);
}

/**
 * triggerPaywallOverlay — Called ONLY when user scrolls to 50% of report
 * This is where QR code, price, and payment button first appear.
 *
 * ── PAYWALL LOGIC ────────────────────────────────────────
 * QR + price 499k (T2) or 7.001.000đ (T3) ONLY shown here.
 * Never shown on landing page or before this scroll milestone.
 * ─────────────────────────────────────────────────────────
 */
function triggerPaywallOverlay(tier) {
  if (STATE.paidTiers.includes(tier)) return;
  if (!STATE.emailCaptured) return; // Must have email first

  track('paywall_triggered', { tier, pct: 50 });
  console.log('[AHAYTA] Paywall triggered at 50% scroll — tier:', tier);

  // Replace teaser with full paywall (QR + price + payment button)
  showPaywallGate(tier, STATE.reportData?.aiText || '');

  // Scroll to paywall after short delay (let DOM update first)
  setTimeout(() => {
    const gateWrap = document.getElementById('report-gate-wrap');
    if (gateWrap) gateWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 350);
}

function updateSmartCTA(pct, tier) {
  const bar = document.getElementById('smart-cta');
  const msg = document.getElementById('scta-msg');
  const btn = document.getElementById('scta-btn');
  const pctEl = document.getElementById('scta-pct');
  if (pctEl) pctEl.textContent = pct + '%';

  if (pct >= 80) {
    if (tier === 1 && STATE.emailCaptured) {
      // T1 fully unlocked after email — CTA is to go to T2
      msg.innerHTML = `Bạn đã đọc xong báo cáo T1. <strong>Muốn có kế hoạch cầm tay chỉ việc?</strong>`;
      btn.textContent = 'Sang Tầng 2 →';
      btn.onclick = () => { startTierSafely(2); track('click_cta', { from: 'smart_cta_80', to: 2 }); };
      bar.classList.add('show');
    } else if (tier === 2 && STATE.paidTiers.includes(2)) {
      msg.innerHTML = `Tầng 2 hoàn thành. <strong>Muốn audit toàn diện 7 mảng?</strong>`;
      btn.textContent = 'Sang Tầng 3 →';
      btn.onclick = () => { startTierSafely(3); track('click_cta', { from: 'smart_cta_80', to: 3 }); };
      bar.classList.add('show');
    } else if (tier < 3 && !STATE.paidTiers.includes(tier)) {
      // Not yet unlocked — nudge to unlock current tier
      msg.innerHTML = `Bạn đã đọc <strong>${pct}%</strong> — phần làm ra tiền đang bị khóa.`;
      btn.textContent = 'Mở khóa →';
      btn.onclick = () => triggerPaywallOverlay(tier);
      bar.classList.add('show');
    }
  } else if (pct >= 50 && tier >= 2 && !STATE.paidTiers.includes(tier)) {
    msg.innerHTML = `Bạn đã đọc <strong>${pct}%</strong> — phần làm ra tiền đang ở phía dưới.`;
    btn.textContent = 'Mở khóa →';
    btn.onclick = () => triggerPaywallOverlay(tier);
    bar.classList.add('show');
  }
}

function setupSmartCTA(tier) {
  // Only show for T2/T3 unpaid — T1 is free after email
  if (STATE.paidTiers.includes(tier) || tier === 1 || tier >= 3) return;
  const msg = document.getElementById('scta-msg');
  const btn = document.getElementById('scta-btn');
  msg.innerHTML = `Phần kế hoạch hành động đang bị khóa.`;
  btn.textContent = 'Mở khóa →';
  btn.onclick = () => triggerPaywallOverlay(tier);
  document.getElementById('smart-cta').classList.add('show');
}


// ═══════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════


// ═══════════════════════════════════════════════
// PDF DOWNLOAD
// Generates a clean branded PDF of the unlocked report
// ── Called after report is unlocked (post email or payment) ──
// ═══════════════════════════════════════════════

function downloadReportPDF(tier) {
  if (!STATE.reportData?.aiText) {
    alert('Vui lòng xem báo cáo đầy đủ trước khi tải.');
    return;
  }

  const a = STATE.answers;
  const bizName = (a.t1_name || a.t1_bizname || a.t3_intro || 'Doanh nghiệp của bạn')
    .split(/[—–]/)[0].trim();
  const rev    = parseFloat(a.t1_revenue || a.t2_fixed_cost  || a.t3_fin_d1 || 0) || 0;
  const profit = parseFloat(a.t1_profit  || a.t2_break_even|| a.t3_fin_d2 || 0) || 0;
  const margin = rev > 0 ? Math.round(profit / rev * 100) : 0;
  const dateStr = new Date().toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'});
  const tierName = window.TIERS[tier]?.name || `Tầng ${tier}`;
  const aiText  = STATE.reportData.aiText;

  // ── Section parser ────────────────────────────────────────
  const allKeys = ['EXECUTIVE DIAGNOSIS','ROOT CAUSE','HIDDEN LOSS','RISK TIMELINE',
    'STRATEGIC LEVERS','QUICK WINS','ACTION PLAN PDCA','ROADMAP',
    'DEEP AUDIT FINDINGS','TOP 5 CRITICAL ISSUES','CHECKLIST TRIỂN KHAI'];
  const parseSection = (key) => {
    const si = aiText.indexOf(key + ':');
    if (si === -1) return '';
    let ei = aiText.length;
    for (const nk of allKeys) {
      if (nk === key) continue;
      const ni = aiText.indexOf(nk + ':', si + 5);
      if (ni !== -1 && ni < ei) ei = ni;
    }
    return aiText.slice(si + key.length + 1, ei).trim();
  };

  // ── Format content: bold numbers, color warnings ──────────
  const fmt = (txt) => {
    if (!txt) return '';
    return txt
      .replace(/\n/g, '<br>')
      .replace(/~(\d+)tr/g, '<strong style="color:#b83828;">~$1tr</strong>')
      .replace(/(\d+)tr\/tháng/g, '<strong style="color:#b83828;">$1tr/tháng</strong>')
      .replace(/⚠️([^\n<]+)/g, '<span style="color:#b83828;font-weight:700;">⚠️$1</span>')
      .replace(/✅([^\n<]+)/g, '<span style="color:#27594a;font-weight:700;">✅$1</span>')
      .replace(/🔴([^\n<]+)/g, '<span style="color:#b83828;font-weight:700;">🔴$1</span>')
      .replace(/🟡([^\n<]+)/g, '<span style="color:#c8922a;font-weight:700;">🟡$1</span>')
      .replace(/🟢([^\n<]+)/g, '<span style="color:#27594a;font-weight:700;">🟢$1</span>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/_(\d+)_/g, '<em>$1</em>');
  };

  // ── Radar SVG from page (with safe label positions) ───────
  const radarEl   = document.getElementById('report-radar');
  const radarSVG  = radarEl?.querySelector('svg')?.outerHTML || '';

  // ── Sections config ───────────────────────────────────────
  const sectionConf = [
    { key:'EXECUTIVE DIAGNOSIS', title:'Chẩn Đoán Tổng Thể',        icon:'🎯', color:'#18355a' },
    { key:'ROOT CAUSE',           title:'Nguyên Nhân Gốc Rễ',         icon:'🔬', color:'#27594a' },
    { key:'HIDDEN LOSS',          title:'Tiền Đang Mất Mỗi Tháng',    icon:'💸', color:'#b83828' },
    { key:'RISK TIMELINE',        title:'Rủi Ro Theo Thời Gian',      icon:'⏰', color:'#c8922a' },
    { key:'STRATEGIC LEVERS',     title:'Đòn Bẩy Tăng Trưởng Quan Trọng', icon:'⚡', color:'#c8922a' },
    { key:'QUICK WINS',           title:'Việc Làm Ngay – Có Tiền Nhanh',   icon:'🚀', color:'#27594a' },
    { key:'ACTION PLAN PDCA',     title:'Cầm Tay Chỉ Việc – Từng Bước Cụ Thể', icon:'📋', color:'#18355a' },
    { key:'ROADMAP',              title:'Lộ Trình 30-60-90 Ngày',          icon:'🗺️', color:'#8b3a2a' },
    ...(tier === 3 ? [
      { key:'DEEP AUDIT FINDINGS',  title:'Kiểm Toán 7 Mảng Kinh Doanh',   icon:'🔍', color:'#18355a' },
      { key:'TOP 5 CRITICAL ISSUES',title:'5 Vấn Đề Đang Làm Bạn Mất Tiền',icon:'💀', color:'#b83828' },
      { key:'CHECKLIST TRIỂN KHAI', title:'15 Việc Làm Ngay – Cầm Tay Chỉ Việc', icon:'✅', color:'#27594a' },
    ] : []),
  ];

  const sectionHtml = sectionConf.map(s => {
    const raw = parseSection(s.key);
    if (!raw) return '';
    return `
      <div style="margin-bottom:28px;border-left:4px solid ${s.color || '#c8922a'};padding:20px 24px;background:#fff;margin-bottom:10px;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:20px;">${s.icon}</span>
            <h2 style="font-size:16px;font-weight:800;color:${s.color};margin:0;line-height:1.2;">${s.title}</h2>
          </div>
          <div style="flex-shrink:0;">${buildSectionIllustration(s.illus || '')}</div>
        </div>
        <div style="font-size:13px;line-height:2;color:#2a2a2a;">${fmt(raw)}</div>
      </div>`;
  }).join('<div style="border-bottom:1px solid #eee;margin:20px 0;"></div>');

  // ── Score bars ────────────────────────────────────────────
  const axes = (typeof calcRadarScores === 'function') ? calcRadarScores() : [];
  const scoreBarsHtml = axes.length > 0 ? `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-bottom:24px;">
      ${axes.map(ax => {
        const col = ax.score >= 65 ? '#27594a' : ax.score >= 40 ? '#c8922a' : '#b83828';
        return `<div>
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
            <span style="font-weight:600;">${ax.label}</span>
            <span style="color:${col};font-weight:800;">${ax.score}/100</span>
          </div>
          <div style="height:6px;background:#f0ece4;border-radius:3px;">
            <div style="height:100%;width:${ax.score}%;background:${col};border-radius:3px;"></div>
          </div>
        </div>`;
      }).join('')}
    </div>` : '';

  // ── Full HTML ─────────────────────────────────────────────
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8">
  <title>Báo cáo AHAYTA — ${bizName}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box;}
    body{font-family:'Helvetica Neue',Arial,sans-serif;font-size:13px;color:#1a1a1a;background:#fff;}
    .page{max-width:780px;margin:0 auto;padding:36px 40px;}
    h1{font-size:24px;font-weight:900;}
    h2{font-size:15px;font-weight:800;}
    .chip{display:inline-block;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;}
    .divider{border:none;border-top:1px solid #e8e0d0;margin:20px 0;}
    @media print{
      .page{padding:20px 24px;}
      h2{page-break-after:avoid;}
      div{page-break-inside:avoid;}
    }
  </style>
  </head><body><div class="page">

    <!-- Header -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;padding-bottom:16px;border-bottom:3px solid #c8922a;">
      <div>
        <div style="font-size:26px;font-weight:900;letter-spacing:0.02em;color:#0e1218;">AHA<span style="color:#c8922a;">YTA</span></div>
        <div style="font-size:11px;color:#aaa;margin-top:2px;letter-spacing:0.1em;text-transform:uppercase;">Business Diagnostic</div>
      </div>
      <div style="text-align:right;font-size:12px;color:#666;">
        <div>Ngày: <strong>${dateStr}</strong></div>
        <div style="color:#c8922a;font-weight:700;">${tierName}</div>
      </div>
    </div>

    <!-- Title -->
    <h1 style="font-size:22px;color:#0e1218;margin-bottom:4px;">Báo cáo Chẩn Đoán Doanh Nghiệp</h1>
    <div style="font-size:15px;color:#7a7060;margin-bottom:24px;">${bizName}</div>

    <!-- Summary boxes -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px;">
      ${[
        {label:'DOANH THU/THÁNG', val: rev > 0 ? rev+'tr' : '—', col: '#0e1218'},
        {label:'LỢI NHUẬN/THÁNG', val: profit > 0 ? profit+'tr' : profit < 0 ? profit+'tr ⚠️' : '—', col: profit > 0 ? '#27594a' : '#b83828'},
        {label:'BIÊN LỢI NHUẬN',  val: margin > 0 ? margin+'%' : '—', col: margin >= 25 ? '#27594a' : margin >= 15 ? '#c8922a' : '#b83828'},
      ].map(it => `
        <div style="background:#f8f5f0;border:1px solid #ddd6c8;padding:14px 16px;border-radius:2px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.12em;color:#999;margin-bottom:6px;">${it.label}</div>
          <div style="font-size:22px;font-weight:900;color:${it.col};">${it.val}</div>
        </div>`).join('')}
    </div>

    <!-- Radar section -->
    ${radarSVG || scoreBarsHtml ? `
    <div style="margin-bottom:24px;page-break-inside:avoid;">
      <h2 style="font-size:14px;color:#0e1218;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
        <span style="display:inline-block;width:4px;height:16px;background:#c8922a;border-radius:2px;"></span>
        Bản đồ sức khỏe doanh nghiệp
      </h2>
      <div style="display:grid;grid-template-columns:240px 1fr;gap:20px;align-items:start;">
        <div style="overflow:hidden;">${radarSVG.replace(/width="[^"]*"/, 'width="220"').replace(/max-width:[^;]*;/, 'max-width:220px;').replace(/margin:0 auto/, 'margin:0') || ''}</div>
        <div>${scoreBarsHtml}</div>
      </div>
    </div>
    <hr class="divider">` : ''}

    <!-- Report sections -->
    ${sectionHtml}

    <!-- Footer -->
    <div style="margin-top:40px;padding-top:20px;border-top:2px solid #ddd6c8;display:flex;justify-content:space-between;align-items:center;">
      <div style="font-size:12px;color:#666;">
        <div style="font-weight:700;color:#0e1218;margin-bottom:2px;">AHAYTA — Chẩn Đoán Thực Chiến</div>
        <div style="color:#c8922a;">thaithuonghoanghuynh.com</div>
      </div>
      <div style="text-align:right;font-size:12px;color:#666;">
        <div style="font-weight:700;color:#0e1218;">Thai Thuong Hoang Huynh</div>
        <div>Tư vấn chiến lược kinh doanh</div>
        <div style="color:#c8922a;">thaithuonghoanghuynh.com</div>
      </div>
    </div>

  </div></body></html>`;

  const printWin = window.open('', '_blank');
  if (!printWin) { alert('Vui lòng cho phép popup để tải PDF.'); return; }
  printWin.document.write(html);
  printWin.document.close();
  setTimeout(() => { printWin.focus(); printWin.print(); }, 600);
  track('download_pdf', { tier });
}

function updateDashboard() {
  const lastScore = STATE.surveys.length > 0 ? STATE.surveys[STATE.surveys.length - 1].score || 0 : 0;

  // Health score
  const scoreEl = document.getElementById('dash-score');
  if (scoreEl) scoreEl.textContent = score || '--';

  const statusEl = document.getElementById('dash-status');
  if (statusEl) {
    if (!score) { statusEl.textContent = 'Chưa có dữ liệu'; statusEl.className = 'health-status'; }
    else if (score >= 70) { statusEl.textContent = '✅ Sức khỏe tốt'; statusEl.className = 'health-status good'; }
    else if (score >= 50) { statusEl.textContent = '⚠️ Cần cải thiện'; statusEl.className = 'health-status medium'; }
    else { statusEl.textContent = '🚨 Cần xử lý gấp'; statusEl.className = 'health-status bad'; }
  }

  // Mini score cards
  if (STATE.latestScores) {
    const mini = document.getElementById('dash-mini-scores');
    if (mini) mini.innerHTML = STATE.latestScores.map(s => `
      <div class="score-card">
        <div class="sc-domain" style="font-size:11px">${s.domain}</div>
        <div class="sc-score" style="color:${s.color};font-size:34px">${s.score}</div>
        <div class="sc-bar" style="margin-top:8px"><div class="sc-fill" style="background:${s.color};width:${s.score}%"></div></div>
      </div>`).join('');
  }

  // Top issues from last report
  const issEl = document.getElementById('dash-top-issues');
  if (issEl && STATE.reportData) {
    const warns = parseAIText(STATE.reportData.aiText || '').warns;
    issEl.innerHTML = warns.length > 0 ? warns.slice(0, 3).map((w, i) => `
      <div class="issue-item">
        <div class="issue-num">${i + 1}</div>
        <div>
          <div class="issue-text">${w}</div>
          <div class="issue-severity ${i === 0 ? 'sev-high' : i === 1 ? 'sev-med' : ''}">
            ${i === 0 ? '🔴 Cao' : i === 1 ? '🟡 Trung bình' : '🟢 Thấp'}
          </div>
        </div>
      </div>`).join('')
    : '<div style="font-size:21px;color:#7a7060;text-align:center;padding:40px">Hoàn thành chẩn đoán để xem vấn đề</div>';
  }

  // Survey history
  const histEl = document.getElementById('survey-history');
  if (histEl && STATE.surveys.length > 0) {
    histEl.innerHTML = STATE.surveys.map((s, i) => `
      <div class="survey-item" onclick="loadSurveyReport(${i})">
        <span class="si-tier si-t${s.tier}">T${s.tier}</span>
        <div class="si-info">
          <div style="font-size:17px;font-weight:600">${window.TIERS[s.tier]?.name || 'Chẩn đoán'}</div>
          <div class="si-date">${new Date(s.date).toLocaleDateString('vi-VN')}</div>
        </div>
        <div class="si-score">${s.score || '--'}</div>
        <div class="si-action">Xem →</div>
      </div>`).join('');
  }

  // Tier status
  const tierEl = document.getElementById('tier-status-display');
  if (tierEl) {
    tierEl.innerHTML = [1, 2, 3].map(t => {
      const done = STATE.completedTiers.includes(t);
      const paid = STATE.paidTiers.includes(t);
      const names = { 1: 'Khám Sức Khỏe Nhanh', 2: 'Chẩn Đoán Chuyên Sâu', 3: 'Audit Chiến Lược' };
      const prices = { 1: 'Miễn phí', 2: '499.000đ', 3: '7.500.000đ' };
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #ddd6c8;">
          <div style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:${done ? '#27594a' : '#ddd6c8'};color:${done ? '#fff' : '#7a7060'};font-weight:700;font-size:14px;">${done ? '✓' : t}</div>
          <div style="flex:1">
            <div style="font-size:17px;font-weight:600;">${names[t]}</div>
            <div style="font-size:13px;color:#7a7060;">${paid ? 'Đã thanh toán' : done ? 'Hoàn thành' : prices[t]}</div>
          </div>
          ${!done ? `<button onclick="startFlow(${t})" style="padding:8px 16px;border:none;border-radius:2px;background:${t === 1 ? '#27594a' : t === 2 ? '#c8922a' : '#18355a'};color:${t === 2 ? '#0e1218' : '#fff'};font-size:13px;font-weight:700;cursor:pointer;">${t === 1 ? 'Bắt đầu' : 'Mua'}</button>` : ''}
        </div>`;
    }).join('');
  }

  // Greeting
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const gEl = document.getElementById('dash-greeting');
  if (gEl) gEl.textContent = `${greet}, ${STATE.user?.name || 'bạn'}! 👋`;
}

function updateActionBoard() {
  const listEl = document.getElementById('action-checklist');
  const progEl = document.getElementById('actions-progress');
  if (!listEl || !STATE.actions.length) return;
  const done = STATE.actions.filter(a => a.done).length;
  if (progEl) progEl.textContent = `${done}/${STATE.actions.length} hoàn thành`;
  listEl.innerHTML = STATE.actions.map((a, i) => `
    <li class="checklist-item${a.done ? ' done' : ''}" onclick="toggleAction(${i})">
      <div class="check-box" style="${a.done ? 'background:#27594a;border-color:#27594a;color:#fff' : ''}">${a.done ? '✓' : ''}</div>
      <div><div class="check-txt">${a.text}</div><div class="check-week">${a.week || 'Tuần 1–4'}</div></div>
    </li>`).join('');
}

function toggleAction(idx) {
  if (STATE.actions[idx]) { STATE.actions[idx].done = !STATE.actions[idx].done; saveToStorage(); updateActionBoard(); }
}

function switchDashTab(tab) {
  const tabs = ['overview', 'reports', 'actions', 'aff'];
  document.querySelectorAll('.dash-tab').forEach((t, i) => t.classList.toggle('active', tabs[i] === tab));
  document.querySelectorAll('.dash-tab-content').forEach(c => c.classList.remove('active'));
  const el = document.getElementById(`tab-${tab}`);
  if (el) el.classList.add('active');
  if (tab === 'aff') updateAffDash();
}

function loadSurveyReport(idx) {
  const s = STATE.surveys[idx];
  if (s) { STATE.reportData = s; renderReport(s.tier, s.aiText); }
}


// ═══════════════════════════════════════════════
// AFFILIATE
// ═══════════════════════════════════════════════

function generateAffCode() {
  STATE.affCode = STATE.user?.email
    ? btoa(STATE.user.email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()
    : 'GUEST' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function updateAffDash() {
  const link = `${window.CONFIG.domain}/?ref=${STATE.affCode}`;
  const el = document.getElementById('aff-link-display');
  if (el) el.value = link;
  document.getElementById('aff-clicks').textContent = STATE.affStats.clicks;
  document.getElementById('aff-referrals').textContent = STATE.affStats.referrals;
  document.getElementById('aff-earned').textContent = new Intl.NumberFormat('vi-VN').format(STATE.affStats.earned) + 'đ';
  // BACKEND HOOK: load real stats from Supabase
  // fetch(window.CONFIG.domain + '/api/affiliate/' + STATE.affCode).then(r => r.json()).then(d => {...})
}

function copyAffLink() {
  const link = `${window.CONFIG.domain}/?ref=${STATE.affCode}`;
  navigator.clipboard?.writeText(link).catch(() => {});
  const btn = document.querySelector('.aff-copy-btn');
  if (btn) { btn.textContent = '✅ Đã copy!'; setTimeout(() => btn.textContent = 'Copy link', 2000); }
  track('copy_aff_link', { code: STATE.affCode });
}


// ═══════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════

function loadNotifications() {
  STATE.notifications = [
    { id: 1, icon: '📊', title: 'Hệ thống sẵn sàng', text: 'Bắt đầu chẩn đoán để nhận báo cáo cá nhân hóa.', time: 'Vừa xong', unread: true },
    { id: 2, icon: '💡', title: 'Mẹo', text: 'Điền thành thật để nhận báo cáo chính xác nhất.', time: '1 phút trước', unread: false },
  ];
  updateBellBadge();
  renderNotifications();
}

function addNotif(n) {
  STATE.notifications.unshift({ id: Date.now(), ...n });
  updateBellBadge();
  renderNotifications();
}

function updateBellBadge() {
  const u = STATE.notifications.filter(n => n.unread).length;
  const b = document.getElementById('bell-badge');
  if (b) { b.style.display = u > 0 ? 'block' : 'none'; b.className = u > 0 ? 'bell-badge show' : 'bell-badge'; }
}

function renderNotifications() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  list.innerHTML = STATE.notifications.map(n => `
    <div class="notif-item${n.unread ? ' unread' : ''}" onclick="handleNotif(${n.id})">
      <div class="notif-icon">${n.icon}</div>
      <div class="notif-body">
        <div class="notif-body-title">${n.title}</div>
        <div class="notif-body-txt">${n.text}</div>
        <div class="notif-body-time">${n.time}</div>
      </div>
    </div>`).join('');
}

function toggleNotif() {
  const p = document.getElementById('notif-panel');
  p.classList.toggle('open');
  if (p.classList.contains('open')) {
    STATE.notifications.forEach(n => n.unread = false);
    updateBellBadge(); renderNotifications();
  }
}

function handleNotif(id) {
  toggleNotif();
  const n = STATE.notifications.find(x => x.id === id);
  if (n?.action === 'report') showScreen('s-report');
}


// ═══════════════════════════════════════════════
// ADMIN PANEL
// Access: Ctrl+Shift+A
// ═══════════════════════════════════════════════

function loadAdminData() {
  // BACKEND HOOK: fetch real data from Supabase
  // fetch(window.CONFIG.api.check_payment + '?status=pending')
  //   .then(r => r.json())
  //   .then(payments => renderAdminPayments(payments));

  // Mock data for UI testing
  buildAdminDashboard();
}

function buildAdminDashboard() {
  const funnelData = [
    { name: 'Truy cập trang chủ',  n: 1000, pct: 100,  color: '#c8922a' },
    { name: 'Bắt đầu Tầng 1',      n: 380,  pct: 38,   color: '#27594a' },
    { name: 'Nhập email',           n: 285,  pct: 75,   color: '#18355a' },
    { name: 'Xem paywall T2',       n: 142,  pct: 49.8, color: '#8b3a2a' },
    { name: 'Bấm "Đã chuyển khoản"', n: 65, pct: 45.8, color: '#5a3a8a' },
    { name: 'Admin xác nhận T2',    n: 59,   pct: 90.8, color: '#2a6048' },
    { name: 'Mua T3',               n: 11,   pct: 18.6, color: '#6b4a9a' },
  ];

  const funnelEl = document.getElementById('admin-funnel');
  if (funnelEl) {
    funnelEl.innerHTML = funnelData.map(s => `
      <div class="funnel-step">
        <div class="funnel-step-name">${s.name}</div>
        <div class="funnel-bar-wrap">
          <div class="funnel-bar-fill" style="width:${s.pct}%;background:${s.color}">
            <span class="funnel-bar-label">${s.n.toLocaleString()}</span>
          </div>
        </div>
        <div class="funnel-step-pct" style="color:${s.color}">${s.pct}%</div>
      </div>`).join('');
  }

  // Pending payments table
  const mockPayments = [
    { name: 'Anh A', email: 'a@company.vn', tier: 2, amount: 499000, ref: 'AHAYTA T2 ACOMP', status: 'pending', date: '2025-01-10 14:32', id: 'pay-001' },
    { name: 'Chị B', email: 'b@xyz.com',    tier: 3, amount: 7001000, ref: 'AHAYTA T3 BXYZ', status: 'pending', date: '2025-01-10 09:15', id: 'pay-002' },
  ];

  const tbody = document.getElementById('admin-tbody');
  if (tbody) {
    tbody.innerHTML = mockPayments.map(p => `
      <tr>
        <td><strong>${p.name}</strong><br><small style="color:#7a7060">${p.email}</small></td>
        <td><span class="badge-tier b-t${p.tier}">T${p.tier}</span></td>
        <td style="font-weight:700">${p.amount.toLocaleString('vi-VN')}đ</td>
        <td style="font-family:'JetBrains Mono',monospace;font-size:13px;">${p.ref}</td>
        <td><span class="badge-tier b-pending">Chờ xác nhận</span></td>
        <td style="font-size:13px;color:#7a7060">${p.date}</td>
        <td>
          <button onclick="adminConfirmPayment('${p.id}', '${p.email}', ${p.tier})"
            style="padding:8px 16px;border:none;background:#27594a;color:#fff;font-size:13px;cursor:pointer;border-radius:2px;">
            ✅ Xác nhận
          </button>
        </td>
      </tr>`).join('');
  }
}

/**
 * Admin confirms payment — DEMO: works instantly / PRODUCTION: calls API
 */
async function adminConfirmPayment(paymentId, userEmail, tier) {
  if (!confirm(`Xác nhận thanh toán cho ${userEmail} — Tầng ${tier}?`)) return;

  if (window.CONFIG.DEMO_MODE) {
    // DEMO: unlock immediately without any network call
    console.log('[AHAYTA DEMO] Admin confirmed payment:', { paymentId, userEmail, tier });
    // Update local state
    if (!STATE.paidTiers.includes(tier)) STATE.paidTiers.push(tier);
    saveToStorage();
    alert(`✅ [DEMO] Đã xác nhận thanh toán cho ${userEmail}\nBáo cáo Tầng ${tier} đã được mở khóa.`);
    buildAdminDashboard();
    return;
  }

  // PRODUCTION: call Netlify Function
  try {
    const res = await fetch(window.CONFIG.api.confirm_payment, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_id: paymentId, admin_key: 'ADMIN_SECRET_KEY' }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    if (d.success) {
      alert(`✅ Đã xác nhận! Email thông báo đã gửi cho ${userEmail}.`);
      loadAdminData();
    } else {
      throw new Error(d.error || 'Unknown error');
    }
  } catch(e) {
    console.error('[AHAYTA] adminConfirmPayment failed:', e.message);
    alert(`❌ Lỗi xác nhận: ${e.message}\nKiểm tra console để biết thêm chi tiết.`);
  }
}


// ═══════════════════════════════════════════════
// LOADING ANIMATION
// ═══════════════════════════════════════════════

function animateLoading() {
  const els = document.querySelectorAll('.l-step');
  let i = 0;
  if (els[0]) els[0].classList.add('active');
  const iv = setInterval(() => {
    if (els[i]) { els[i].classList.remove('active'); els[i].classList.add('done'); }
    i++;
    if (i < els.length) els[i].classList.add('active');
    else clearInterval(iv);
  }, 950);
}


// ═══════════════════════════════════════════════
// REFERRAL TRACKING
// ═══════════════════════════════════════════════

function checkReferral() {
  const ref = new URLSearchParams(window.location.search).get('ref');
  if (ref) {
    localStorage.setItem('ahayta_ref', ref);
    track('referral_click', { ref });
    // BACKEND HOOK: POST /api/referral/click { ref }
  }
}


// ═══════════════════════════════════════════════
// APP INITIALIZATION
// ═══════════════════════════════════════════════

// ═══════════════════════════════════════════════
// APP INITIALIZATION — Race-condition-safe
//
// Problem solved: `const CONFIG` is block-scoped.
// With plain <script> tags, DOMContentLoaded can
// fire before sibling scripts have executed in
// some browsers/cache states → CONFIG undefined.
//
// Solution:
// 1. config.js + questions.js use window.CONFIG /
//    window.TIERS (always global, always accessible)
// 2. index.html uses `defer` on all scripts →
//    guaranteed parse order + execute after DOM ready
// 3. app.js exposes initApp() which validates
//    window.CONFIG + window.TIERS before running
// 4. If defer scripts haven't run yet (edge case),
//    initApp() polls with requestAnimationFrame
// ═══════════════════════════════════════════════

/**
 * initApp — The single entry point.
 * Guards against CONFIG/window.TIERS not ready yet.
 * Safe to call multiple times (idempotent via flag).
 */
let __appInitDone = false;

function initApp() {
  // Idempotent guard
  if (__appInitDone) return;

  // ── VALIDATE DEPENDENCIES ────────────────────────────
  // config.js sets window.CONFIG directly (no const)
  // questions.js sets window.TIERS directly (no const)
  // Both use defer so they run before this function is called
  const cfg = window.CONFIG;
  const trs = window.TIERS || window.QUESTIONS || window.QUESTION_BANK;

  if (!cfg) {
    console.error('[AHAYTA] ✗ CONFIG not ready.',
      'window.CONFIG:', typeof window.CONFIG,
      '| Loaded sentinel:', window.__AHAYTA_CONFIG_LOADED__
    );
    if (document.body) {
      document.body.innerHTML = '<div style="padding:48px;font-family:sans-serif;text-align:center;color:#b83828;">' +
        '<h2 style="font-size:24px;margin-bottom:12px;">⚠️ Lỗi tải config.js</h2>' +
        '<p style="font-size:16px;color:#555;">Không tải được config.js.<br>' +
        'Kiểm tra F12 → Network → file config.js có lỗi không.</p></div>';
    }
    return;
  }

  if (!trs) {
    console.error('[AHAYTA] ✗ TIERS not ready.',
      'window.TIERS:', typeof window.TIERS,
      '| Loaded sentinel:', window.__AHAYTA_QUESTIONS_LOADED__
    );
    if (document.body) {
      document.body.innerHTML = '<div style="padding:48px;font-family:sans-serif;text-align:center;color:#b83828;">' +
        '<h2 style="font-size:24px;margin-bottom:12px;">⚠️ Lỗi tải questions.js</h2>' +
        '<p style="font-size:16px;color:#555;">Không tải được js/questions.js.<br>' +
        'Kiểm tra F12 → Network → file có lỗi không.</p></div>';
    }
    return;
  }

  // Normalize — ensure all aliases point to same object
  window.CONFIG        = cfg;
  window.TIERS         = trs;
  window.QUESTIONS     = trs;
  window.QUESTION_BANK = trs;

  __appInitDone = true;
  console.log('[AHAYTA] ✓ App init OK — CONFIG loaded, TIERS loaded, app running.',
    '| DEMO_MODE:', window.CONFIG.DEMO_MODE,
    '| T1:', window.TIERS[1]?.qs?.length, 'câu',
    '| T2:', window.TIERS[2]?.qs?.length, 'câu',
    '| T3:', window.TIERS[3]?.qs?.length, 'câu'
  );

  // ── DEMO MODE BANNER ──────────────────────────────────
  if (window.CONFIG.DEMO_MODE) {
    const banner = document.createElement('div');
    banner.id = 'demo-banner';
    banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;background:#18355a;color:#fff;text-align:center;padding:8px 16px;font-size:13px;font-family:monospace;display:flex;align-items:center;justify-content:center;gap:16px;';
    banner.innerHTML = `
      <span>🧪 DEMO MODE — Toàn bộ backend được mock. Không gửi email thật, không lưu Supabase.</span>
      <span style="background:rgba(255,255,255,0.15);padding:4px 12px;cursor:pointer;border-radius:2px;" onclick="this.parentElement.style.display='none'">Ẩn ×</span>`;
    document.body.appendChild(banner);
    console.log('%c[AHAYTA DEMO MODE]', 'background:#18355a;color:#e8b84b;font-weight:bold;padding:4px 8px;',
      'DEMO_MODE = true. Đổi sang false trong config.js để bật production.');
  }

  // Check for referral in URL
  checkReferral();

  // Restore session from localStorage
  loadFromStorage();

  // Init UI from config
  const mbAccEl   = document.getElementById('mb-account-display');
  if (mbAccEl)   mbAccEl.textContent = window.CONFIG.bank?.number || '0916686893';
  const mbOwnerEl = document.getElementById('mb-owner-display');
  if (mbOwnerEl) mbOwnerEl.textContent = window.CONFIG.bank?.owner || 'THAI THUONG HOANG HUYNH';

  // Show/hide test-mode elements based on config
  const testBtn   = document.getElementById('btn-test-bypass');
  if (testBtn)   testBtn.style.display = (window.CONFIG.DEMO_MODE || window.CONFIG.payment_mode === 'test') ? 'block' : 'none';
  const adminWrap = document.getElementById('admin-confirm-wrap');
  if (adminWrap) adminWrap.style.display = (window.CONFIG.DEMO_MODE || window.CONFIG.payment_mode === 'test') ? 'block' : 'none';

  // Restore user session
  if (STATE.user) updateNavUser();
  generateAffCode();
  loadNotifications();
  buildAdminDashboard();

  // Global event listeners
  document.addEventListener('click', e => {
    const p = document.getElementById('notif-panel');
    const b = document.getElementById('nav-bell');
    if (p?.classList.contains('open') && !p.contains(e.target) && !b?.contains(e.target)) {
      p.classList.remove('open');
    }
  });

  // Admin shortcut: Ctrl+Shift+A
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') showScreen('s-admin');
  });
}

// (entry point below)

// ── ENTRY POINT ──────────────────────────────────────────────────────────────
// Plain <script> tags in index.html guarantee config.js and questions.js
// are fully executed before app.js is parsed. So window.CONFIG and
// window.TIERS are always defined by the time this line runs.
//
// We still guard with DOMContentLoaded in case body isn't fully parsed yet
// (script tags are at bottom of body — DOM is ready, but safe check anyway).
// ─────────────────────────────────────────────────────────────────────────────

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
