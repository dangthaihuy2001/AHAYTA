/**
 * AHAYTA — QUESTION BANK
 * ─────────────────────────────────────────────
 * Toàn bộ câu hỏi 3 tầng:
 *   T1: 24 câu — Khám sức khỏe doanh nghiệp nhanh
 *   T2: 42 câu — Chẩn đoán chuyên sâu
 *   T3: 106 câu — Kiểm toán chiến lược toàn diện
 *
 * Cấu trúc mỗi câu: {id, t, q, h, opts/min/max/def/unit/ph}
 */

const TIERS = {
  1: {
    name:'Chẩn Đoán Nhanh – Miễn Phí', color:'#27594a', colorName:'sage',
    pill:'TẦNG 1 — MIỄN PHÍ', btnCls:'btn-sage',
    loadSteps:['Đọc dữ liệu doanh nghiệp','Tính điểm sức khỏe 8 mảng','Xác định điểm nghẽn chính','Tạo báo cáo cá nhân hóa'],
    qs:[
      // ── PHẦN 1: THÔNG TIN CƠ BẢN (9 câu) ──
// ══════════════════════════════════════════════
  // PHẦN 1: THÔNG TIN CƠ BẢN (9 câu)
  // ══════════════════════════════════════════════

  {id:'t1_name', t:'text',
    q:'Tên của bạn là gì?',
    h:'Để AHAYTA xưng hô đúng trong toàn bộ báo cáo',
    ph:'Ví dụ: Chị Lan, Anh Minh...'},

  {id:'t1_bizname', t:'text',
    q:'Tên doanh nghiệp của bạn?',
    h:'Tên thương hiệu hoặc tên công ty đang kinh doanh',
    ph:'Ví dụ: Chuỗi Spa Thiên Nhiên, Công ty ABC...'},

  {id:'t1_industry', t:'text',
    q:'Lĩnh vực kinh doanh chính?',
    h:'Càng cụ thể càng tốt — giúp báo cáo so sánh đúng chuẩn ngành',
    ph:'Ví dụ: F&B, Spa & chăm sóc sắc đẹp, Bất động sản, Giáo dục...'},

  {id:'t1_years', t:'choice',
    q:'Doanh nghiệp đã hoạt động được bao lâu?',
    h:'Thời gian hoạt động ảnh hưởng đến chiến lược phù hợp với bạn',
    opts:['Dưới 1 năm','1–3 năm','3–7 năm','Trên 7 năm']},

  {id:'t1_revenue', t:'money',
    q:'Doanh thu trung bình mỗi tháng?',
    h:'Ước tính 3 tháng gần nhất — không cần số chính xác tuyệt đối. Nhập số triệu, ví dụ: 150 = 150 triệu/tháng',
    ph:'150', unit:'triệu/tháng'},

  {id:'t1_profit', t:'money',
    q:'Lợi nhuận thực nhận mỗi tháng sau tất cả chi phí?',
    h:'Số tiền còn lại sau khi trừ hết lương, thuê mặt bằng, nguyên liệu, quảng cáo, lương bạn... Nhập số triệu',
    ph:'30', unit:'triệu/tháng'},

  {id:'t1_team_size', t:'choice',
    q:'Hiện có bao nhiêu nhân viên (kể cả bán thời gian)?',
    h:'Bao gồm cả cộng tác viên làm thường xuyên',
    opts:['1–5 người','6–15 người','16–30 người','31–50 người','Trên 50 người']},

  {id:'t1_locations', t:'choice',
    q:'Bạn đang kinh doanh tại bao nhiêu địa điểm / chi nhánh?',
    h:'Cửa hàng, văn phòng, điểm phục vụ khách trực tiếp',
    opts:['1 địa điểm','2–3 địa điểm','4–10 địa điểm','Hơn 10 địa điểm','Chỉ kinh doanh online']},

  {id:'t1_model', t:'choice',
    q:'Mô hình kinh doanh chính của bạn là gì?',
    h:'Chọn mô hình chiếm phần lớn doanh thu',
    opts:['Bán sản phẩm vật lý','Cung cấp dịch vụ','Kết hợp sản phẩm + dịch vụ','Gói định kỳ / Subscription','Bán cho doanh nghiệp khác (B2B)']},

  // ══════════════════════════════════════════════
  // PHẦN 2: VẬN HÀNH & BÁN HÀNG (6 câu)
  // ══════════════════════════════════════════════

  {id:'t1_ops_level', t:'choice',
    q:'Vận hành hiện tại phụ thuộc vào bạn đến mức nào?',
    h:'Hãy thành thật — đây là chỉ số quan trọng nhất để đánh giá khả năng mở rộng',
    opts:['🔴 Hoàn toàn phụ thuộc vào tôi — tôi nghỉ là doanh nghiệp dừng','🟡 Phụ thuộc khá nhiều — nhân viên cần tôi quyết định hầu hết việc','🟢 Có hệ thống — nhân viên tự xử lý được phần lớn công việc','⭐ Gần như tự chạy — tôi chỉ cần theo dõi và ra quyết định lớn']},

  {id:'t1_repeat_rate', t:'choice',
    q:'Tỷ lệ khách hàng quay lại mua lần nữa khoảng bao nhiêu?',
    h:'Ước tính trong 3–6 tháng gần nhất. Chỉ số này phản ánh độ trung thành và chất lượng trải nghiệm',
    opts:['Dưới 20% — hầu hết khách mua 1 lần rồi không quay lại','20–40% — có một số khách trung thành','40–60% — khá nhiều khách quay lại','Trên 60% — đa số khách hàng mua lại thường xuyên']},

  {id:'t1_ad_dependence', t:'choice',
    q:'Nếu dừng toàn bộ quảng cáo trả phí hôm nay, doanh thu sẽ bị ảnh hưởng thế nào?',
    h:'Câu hỏi này đo mức độ rủi ro phụ thuộc vào kênh trả phí — quan trọng để đánh giá sức bền tăng trưởng',
    opts:['Giảm trên 70% — doanh thu gần như sập','Giảm 40–70% — ảnh hưởng nghiêm trọng','Giảm dưới 40% — vẫn duy trì được','Không giảm đáng kể — có nhiều kênh tự nhiên']},

  {id:'t1_main_channel', t:'choice',
    q:'Khách hàng hiện tại đến từ đâu là chủ yếu?',
    h:'Chọn kênh mang lại nhiều khách nhất — dù chỉ 1 kênh cũng không sao, quan trọng là trung thực',
    opts:['Facebook / Instagram Ads','Google Ads / SEO','Zalo / Zalo Ads','Giới thiệu từ khách cũ (referral)','Cửa hàng / chi nhánh thực tế (walk-in)','Sàn TMĐT (Shopee, Lazada, TikTok Shop...)','TikTok / YouTube tự nhiên (organic)','Khác (email, hội nhóm, sự kiện...)']},

  {id:'t1_conversion_feeling', t:'choice',
    q:'Nếu 10 người hỏi mua sản phẩm/dịch vụ của bạn, khoảng mấy người thực sự mua?',
    h:'Ước tính thực tế — chỉ số tỷ lệ chốt đơn, dùng để đánh giá hiệu quả bán hàng so với ngành',
    opts:['1–2 người (10–20%)','3–4 người (30–40%)','5–6 người (50–60%)','7 người trở lên (70%+)']},

  {id:'t1_bottleneck_main', t:'choice',
    q:'Theo bạn, yếu tố kìm hãm tăng trưởng lớn nhất hiện nay là gì?',
    h:'Chọn 1 yếu tố bạn cảm thấy đang cản trở nhất — nếu giải quyết được sẽ tạo bước ngoặt lớn nhất',
    opts:['Thiếu khách hàng mới','Khó chốt đơn — sales yếu','Khách mua xong không quay lại','Lợi nhuận thấp / chi phí quá cao','Vận hành rối, thiếu hệ thống và quy trình','Đội ngũ yếu — tuyển không được người tốt']},

  // ══════════════════════════════════════════════
  // PHẦN 3: CẢM XÚC & ĐIỂM NGHẼN (5 câu)
  // ══════════════════════════════════════════════

  {id:'t1_future_feeling', t:'choice',
    q:'Nếu 12 tháng nữa doanh nghiệp vẫn như hiện tại — không tệ hơn nhưng cũng không tốt hơn — bạn cảm thấy thế nào?',
    h:'Câu hỏi này không có đáp án đúng sai — chỉ để đo mức độ cấp bách bạn cảm nhận',
    opts:['😰 Rất lo — cần thay đổi ngay, không thể tiếp tục như vậy','😕 Không hài lòng — nhưng chưa biết phải bắt đầu từ đâu','😐 Bình thường — chấp nhận được, chưa có áp lực lớn','😌 Vẫn ổn — đang ổn định, chưa thấy cần thay đổi gấp']},

  {id:'t1_biggest_pain', t:'textarea',
    q:'Khó khăn lớn nhất bạn đang gặp phải hiện nay là gì?',
    h:'Mô tả ngắn gọn 1–3 câu. Không cần hoàn hảo — viết như đang kể với người bạn tin tưởng. Đây là input quan trọng nhất để báo cáo cá nhân hóa đúng với bạn',
    ph:'Ví dụ: Tôi đang tìm cách tăng số khách mới mà không phụ thuộc quá nhiều vào quảng cáo, vì chi phí ads đang tăng cao...'},

  {id:'t1_fear_scale', t:'choice',
    q:'Điều bạn lo lắng nhất khi nghĩ đến việc mở rộng quy mô là gì?',
    h:'Nỗi lo này thường chỉ ra đúng điểm yếu hệ thống cần giải quyết trước khi scale',
    opts:['Mất kiểm soát chất lượng khi quy mô lớn hơn','Không tìm được nhân sự tốt và đủ tin cậy','Rủi ro mất vốn khi đầu tư mở rộng','Quá nhiều việc cùng lúc, không quản lý xuể','Chưa lo lắng gì — đang tập trung ổn định trước']},

  // ══════════════════════════════════════════════
  // PHẦN 4: ĐỘNG LỰC & SẴN SÀNG (4 câu)
  // ══════════════════════════════════════════════

  {id:'t1_dream_action', t:'choice',
    q:'Nếu doanh nghiệp chạy đúng như bạn mong muốn, điều đầu tiên bạn sẽ làm là gì?',
    h:'Câu trả lời này tiết lộ động lực thực sự của bạn — giúp báo cáo đề xuất chiến lược phù hợp với mục tiêu sống, không chỉ mục tiêu kinh doanh',
    opts:['Nghỉ ngơi và cân bằng cuộc sống — làm ít hơn nhưng sống tốt hơn','Mở rộng nhanh — thêm chi nhánh, sản phẩm mới','Tái đầu tư lợi nhuận để scale lớn hơn','Làm ít việc hơn, tập trung vào chiến lược và phát triển bản thân']},

  {id:'t1_readiness', t:'choice',
    q:'Bạn sẵn sàng thay đổi và cải thiện doanh nghiệp đến mức nào ngay lúc này?',
    h:'Không có câu trả lời sai — AHAYTA sẽ đề xuất lộ trình phù hợp với mức độ sẵn sàng thực tế của bạn',
    opts:['🔥 Sẵn sàng hành động ngay — cho tôi biết cần làm gì','⏳ Sẵn sàng trong 1–2 tuần — cần sắp xếp thêm','🤔 Cần xem thêm thông tin chi tiết trước khi quyết định','😴 Chưa sẵn sàng lúc này — chỉ đang tìm hiểu']},

  {id:'t1_invest_range', t:'choice',
    q:'Nếu có giải pháp rõ ràng giúp tăng lợi nhuận ít nhất 30%, bạn sẵn sàng đầu tư bao nhiêu?',
    h:'Câu hỏi này không phải về giá dịch vụ — mà để hiểu ngưỡng đầu tư hợp lý của bạn để đề xuất đúng loại giải pháp',
    opts:['Dưới 5 triệu','5–20 triệu','20–50 triệu','Trên 50 triệu — nếu chắc chắn có kết quả']},

  {id:'t1_working_style', t:'choice',
    q:'Phong cách làm việc của bạn gần nhất với loại nào?',
    h:'Không có loại nào tốt hơn — câu hỏi này để báo cáo đề xuất cách triển khai phù hợp với cách bạn tư duy và hành động',
    opts:['⚡ Thích hành động nhanh — làm rồi học từ thực tế','📚 Thích học kỹ, nghiên cứu trước rồi mới làm','🤝 Thích trao đổi, học từ người khác và kết nối','📋 Thích lập kế hoạch chi tiết và đi từng bước']},

  // ══════════════════════════════════════════════
  // CUỐI: EMAIL (đặt cuối sau khi user đã cam kết)
  // ══════════════════════════════════════════════

  {id:'t1_contact', t:'text',
    q:'Email của bạn để nhận báo cáo chẩn đoán đầy đủ?',
    h:'Báo cáo sẽ được gửi ngay sau khi phân tích xong — kiểm tra cả hộp thư Spam nếu không thấy',
    ph:'ten.ban@email.com'},
    ]
  },

    2: {
    name:"Chẩn Đoán Chuyên Sâu", color:'#c8922a', colorName:'gold',
    pill:"TẦNG 2 — CHUYÊN SÂU", btnCls:'btn-gold',
    loadSteps:["Phân tích mô hình kinh doanh", "Tính Five Ways metrics", "Đánh giá chuỗi giá trị", "Xác định Gap A→B", "Phân tích điểm nghẽn từng mảng", "Tạo báo cáo 4 phần", "Khớp giải pháp phù hợp"],
    qs:[
// ══════════════════════════════════════════════
  // PHẦN A: TÀI CHÍNH (8 câu)
  // ══════════════════════════════════════════════

  {id:'t2_fixed_cost', t:'money',
    q:'Tổng chi phí cố định mỗi tháng khoảng bao nhiêu?',
    h:'Bao gồm: thuê mặt bằng, lương cố định, khấu hao, phần mềm, dịch vụ định kỳ... Nhập số triệu',
    ph:'80', unit:'triệu/tháng'},

  {id:'t2_variable_cost', t:'choice',
    q:'Tỷ lệ chi phí biến đổi so với doanh thu hiện nay khoảng bao nhiêu?',
    h:'Chi phí biến đổi tăng/giảm theo doanh thu: nguyên liệu, hoa hồng, vận chuyển, nhân công thời vụ...',
    opts:['Dưới 30%','30–50%','50–70%','Trên 70%']},

  {id:'t2_break_even', t:'money',
    q:'Điểm hòa vốn hàng tháng (doanh thu tối thiểu để không lỗ) là bao nhiêu?',
    h:'Nếu chưa tính chính xác, ước tính cũng được — quan trọng hơn là có con số để đối chiếu',
    ph:'120', unit:'triệu/tháng'},

  {id:'t2_cac', t:'money',
    q:'Chi phí để có 1 khách hàng mới (CAC) trung bình là bao nhiêu?',
    h:'Cách tính đơn giản: Tổng chi phí marketing + sales tháng vừa rồi ÷ số khách mới tháng đó. Ví dụ: chi 30tr có 20 khách = 1.5tr/khách',
    ph:'2.5', unit:'triệu/khách'},

  {id:'t2_ltv', t:'choice',
    q:'Giá trị trọn đời (LTV) trung bình của 1 khách hàng khoảng bao nhiêu?',
    h:'Tổng số tiền trung bình 1 khách mang lại từ lần mua đầu đến khi không mua nữa',
    opts:['Dưới 5 triệu','5–20 triệu','20–50 triệu','Trên 50 triệu','Chưa tính được']},

  {id:'t2_profit_margin_trend', t:'choice',
    q:'Biên lợi nhuận của bạn trong 6 tháng qua đang đi theo hướng nào?',
    h:'So sánh biên lợi nhuận bây giờ với 6 tháng trước — không phải so với cùng kỳ năm ngoái',
    opts:['📈 Tăng dần — kinh doanh ngày càng hiệu quả hơn','➡️ Giữ nguyên — ổn định nhưng không cải thiện','📉 Giảm dần — đang bị bào mòn dần']},

  {id:'t2_debt', t:'choice',
    q:'Tổng nợ vay ngân hàng / nợ ngoài hiện tại ở mức nào?',
    h:'Bao gồm vay ngân hàng, vay cá nhân, nợ nhà cung cấp — ảnh hưởng trực tiếp đến dòng tiền và khả năng đầu tư',
    opts:['Không có nợ','Dưới 100 triệu','100–500 triệu','500 triệu – 2 tỷ','Trên 2 tỷ']},

  {id:'t2_financial_report', t:'choice',
    q:'Bạn có báo cáo lãi lỗ (P&L) hàng tháng rõ ràng không?',
    h:'P&L cho biết chính xác tiền vào, tiền ra, lợi nhuận thực. Không có P&L = không biết doanh nghiệp thật sự đang lãi hay lỗ',
    opts:['✅ Có đầy đủ — xem hàng tháng','🗂️ Có nhưng đơn giản — chỉ thu/chi','📝 Chỉ ước tính trong đầu','❌ Không có']},

  {id:'t2_cash_flow', t:'choice',
    q:'Dòng tiền (cash flow) thực tế hàng tháng của bạn đang như thế nào?',
    h:'Dòng tiền ≠ lợi nhuận. Nhiều doanh nghiệp lãi trên sổ nhưng thiếu tiền mặt để hoạt động',
    opts:['💪 Dương đều — luôn có tiền dự trữ','😐 Hòa — đủ xài nhưng không tích lũy được','😰 Âm một số tháng — phải xoay sở','🔴 Thường xuyên thiếu tiền mặt']},

  // ══════════════════════════════════════════════
  // PHẦN B: MARKETING & LEADS (7 câu)
  // ══════════════════════════════════════════════

  {id:'t2_leads_month', t:'text',
    q:'Mỗi tháng có khoảng bao nhiêu người liên hệ hỏi mua (leads)?',
    h:'Ước tính tổng từ tất cả kênh — inbox FB, Zalo, website, điện thoại, đến cửa hàng...',
    ph:'Khoảng 120 người/tháng'},

  {id:'t2_lead_source_main', t:'choice',
    q:'Nguồn leads lớn nhất của bạn hiện nay là gì?',
    h:'Kênh nào đang mang lại nhiều người hỏi mua nhất — không nhất thiết là chất lượng nhất',
    opts:['Facebook / Instagram Ads','Google Ads / SEO','Zalo / Zalo Ads','Giới thiệu từ khách cũ (referral)','Cửa hàng thực tế / walk-in','Sàn TMĐT (Shopee, Lazada, TikTok Shop)','TikTok / YouTube tự nhiên','Khác']},

  {id:'t2_lead_quality', t:'choice',
    q:'Chất lượng leads từ nguồn chính bạn đánh giá thế nào?',
    h:'Leads chất lượng cao = đúng đối tượng, có nhu cầu thật, có khả năng mua. Leads kém = hỏi cho vui, sai target, không có ngân sách',
    opts:['⭐⭐⭐⭐ Rất tốt — đúng người, đúng nhu cầu','⭐⭐⭐ Tốt — phần lớn đúng target','⭐⭐ Trung bình — có nhiều người không phù hợp','⭐ Thấp — phần lớn không phải đối tượng']},

  {id:'t2_ad_spend', t:'money',
    q:'Chi phí quảng cáo trả phí trung bình mỗi tháng?',
    h:'Tổng tất cả kênh: Facebook Ads, Google Ads, TikTok Ads, Zalo Ads... Nếu không chạy ads thì điền 0',
    ph:'15', unit:'triệu/tháng'},

  {id:'t2_organic_ratio', t:'choice',
    q:'Tỷ lệ leads đến từ kênh miễn phí (organic, referral, walk-in) chiếm bao nhiêu %?',
    h:'Kênh miễn phí = không tốn tiền quảng cáo trực tiếp. Tỷ lệ cao = doanh nghiệp khỏe và bền vững hơn',
    opts:['Dưới 20% — gần như phụ thuộc hoàn toàn ads','20–40%','40–60%','Trên 60% — ít phụ thuộc ads']},

  {id:'t2_referral_program', t:'choice',
    q:'Bạn có chương trình giới thiệu khách hàng (referral) chính thức không?',
    h:'Chương trình chính thức = có quy tắc rõ ràng, có ưu đãi cụ thể cho người giới thiệu, được truyền thông đến khách hàng',
    opts:['❌ Không có — khách giới thiệu tự nhiên','😐 Có nhưng không chính thức — cảm ơn miệng hoặc tặng nhỏ','📋 Có chương trình rõ ràng — khách biết và tham gia','🚀 Có hệ thống affiliate hoàn chỉnh']},

  {id:'t2_lead_nurture', t:'choice',
    q:'Bạn có hệ thống chăm sóc leads chưa mua (nurturing) không?',
    h:'Nurturing = tiếp tục tiếp cận người đã hỏi nhưng chưa mua. Phần lớn khách cần 3–7 lần tiếp xúc trước khi quyết định',
    opts:['❌ Không — hỏi không mua là bỏ','📱 Thủ công — nhắn tin / gọi theo cảm tính','📋 Có quy trình cơ bản — follow-up theo bước','🤖 Có hệ thống tự động — email/Zalo sequence']},

  {id:'t2_marketing_track', t:'choice',
    q:'Bạn có đo lường hiệu quả từng kênh marketing không?',
    h:'Đo lường = biết chính xác kênh nào tốn bao nhiêu tiền, mang về bao nhiêu leads, bao nhiêu đơn hàng và bao nhiêu lợi nhuận',
    opts:['❌ Không đo — chạy theo cảm tính','📊 Đo cơ bản — biết leads từ đâu','📈 Đo khá tốt — có số liệu để so sánh','✅ Đo đầy đủ — biết ROI từng kênh']},

  // ══════════════════════════════════════════════
  // PHẦN C: BÁN HÀNG (9 câu)
  // ══════════════════════════════════════════════

  {id:'t2_conversion_rate', t:'slider',
    q:'Tỷ lệ chuyển đổi từ người hỏi mua thành khách mua thực sự?',
    h:'Ví dụ: 100 người liên hệ, 25 người mua = 25%. Nếu không biết chính xác, ước tính cũng được',
    min:1, max:70, def:20, unit:'%'},

  {id:'t2_sales_cycle', t:'choice',
    q:'Thời gian trung bình từ lúc khách liên hệ đến khi chốt đơn?',
    h:'Tính từ lần đầu khách hỏi đến khi thanh toán / ký hợp đồng',
    opts:['Trong ngày hoặc 1–3 ngày','4–7 ngày','1–2 tuần','Hơn 2 tuần']},

  {id:'t2_lost_step', t:'text',
    q:'Bước nào trong quy trình bán hàng thường mất khách nhiều nhất?',
    h:'Ví dụ: "Khách hỏi giá xong là mất" hay "Đã tư vấn xong nhưng khách nói để suy nghĩ rồi không thấy nữa"',
    ph:'Ví dụ: Sau khi báo giá, khách thường im lặng và không phản hồi...'},

  {id:'t2_sales_script', t:'choice',
    q:'Bạn có kịch bản tư vấn / bán hàng chuẩn hóa không?',
    h:'Kịch bản chuẩn = mọi nhân viên đều xử lý theo cùng một quy trình, bao gồm cả cách xử lý từ chối phổ biến',
    opts:['❌ Không có — mỗi người tư vấn theo cách riêng','📝 Có nhưng chưa hoàn chỉnh — thiếu nhiều tình huống','📋 Có và được đào tạo — nhưng chưa nhất quán','✅ Có và dùng thường xuyên — kết quả ổn định']},

  {id:'t2_upsell_system', t:'choice',
    q:'Bạn có hệ thống bán thêm (upsell / cross-sell) không?',
    h:'Upsell = đề xuất sản phẩm cao hơn. Cross-sell = bán thêm sản phẩm liên quan. Đây là nguồn tăng doanh thu không cần thêm khách',
    opts:['❌ Không có','🤝 Thủ công — nhân viên tự đề xuất khi nhớ','📋 Có kịch bản cơ bản — nhưng không nhất quán','✅ Có hệ thống tốt — tỷ lệ upsell đo được']},

  {id:'t2_price_increase', t:'choice',
    q:'Lần cuối bạn tăng giá sản phẩm/dịch vụ là khi nào?',
    h:'Không tăng giá trong khi chi phí tăng = lợi nhuận đang giảm dần từng năm mà bạn không để ý',
    opts:['Chưa từng tăng giá','Hơn 2 năm trước','1–2 năm trước','Trong 12 tháng gần đây']},

  {id:'t2_pricing_method', t:'choice',
    q:'Bạn đang định giá chủ yếu dựa trên cơ sở nào?',
    h:'Cách định giá quyết định biên lợi nhuận và định vị thương hiệu. Định giá theo giá trị cho phép bạn tính giá cao hơn mà khách vẫn hài lòng',
    opts:['💰 Theo chi phí — cộng thêm % lãi vào giá vốn','🏪 Theo đối thủ — xem thị trường rồi định giá gần bằng','💎 Theo giá trị mang lại cho khách','🤔 Theo cảm tính — chưa có phương pháp rõ ràng']},

  {id:'t2_pricing_power', t:'choice',
    q:'Nếu bạn tăng giá 15%, bạn nghĩ phản ứng của khách hàng sẽ như thế nào?',
    h:'Câu hỏi này đo "pricing power" — khả năng định giá cao mà không mất khách. Thương hiệu mạnh = pricing power cao',
    opts:['Hầu hết chấp nhận — họ mua vì giá trị, không phải vì rẻ','Một số phản đối nhưng đa số vẫn mua','Nhiều người sẽ đi tìm chỗ khác','Chắc mất phần lớn khách — đang cạnh tranh bằng giá']},

  {id:'t2_follow_up', t:'choice',
    q:'Bạn có hệ thống chăm sóc lại khách đã mua (after-sales follow-up) không?',
    h:'Sau khi bán xong: hỏi thăm, nhắc nhở tái mua, gửi thông tin hữu ích, chúc mừng dịp đặc biệt... Đây là chìa khóa tăng retention',
    opts:['❌ Không có — bán xong là xong','📱 Thủ công — nhớ thì nhắn','📋 Có quy trình cơ bản','🤖 Có hệ thống tự động — email/Zalo/SMS sequence']},

  {id:'t2_nps', t:'choice',
    q:'Nếu hỏi khách hàng "Bạn có giới thiệu chúng tôi cho bạn bè không?", đa số sẽ nói gì?',
    h:'Đây là cách đo NPS (Net Promoter Score) — chỉ số trung thành quan trọng nhất. Khách sẵn sàng giới thiệu = sản phẩm/dịch vụ thực sự tốt',
    opts:['🌟 Chắc chắn có — họ đang giới thiệu chủ động','😊 Có thể có — nếu được hỏi','😐 Không chắc — hài lòng nhưng không nhiệt tình','😕 Không nghĩ họ sẽ giới thiệu']},

  // ══════════════════════════════════════════════
  // PHẦN D: SẢN PHẨM & RETENTION (7 câu)
  // ══════════════════════════════════════════════

  {id:'t2_aov', t:'money',
    q:'Giá trị đơn hàng trung bình (AOV) hiện nay là bao nhiêu?',
    h:'Tổng doanh thu tháng ÷ số đơn hàng tháng đó = AOV. Tăng AOV là cách tăng doanh thu nhanh nhất mà không cần thêm khách',
    ph:'2.5', unit:'triệu/đơn'},

  {id:'t2_repeat_rate', t:'choice',
    q:'Tỷ lệ khách hàng quay lại mua lần 2 trở lên?',
    h:'Chỉ tính khách đã mua ít nhất 1 lần trước đó. Tỷ lệ cao = sản phẩm/dịch vụ tốt và có sức giữ chân',
    opts:['Dưới 20%','20–40%','40–60%','Trên 60%']},

  {id:'t2_churn_rate', t:'choice',
    q:'Tỷ lệ khách hàng rời đi (không mua nữa) mỗi tháng khoảng bao nhiêu %?',
    h:'Ví dụ: Đầu tháng có 100 khách đang mua, cuối tháng 10 người không mua nữa = churn 10%. Churn cao = đang đổ nước vào xô thủng',
    opts:['Dưới 5%','5–10%','10–20%','Trên 20%','Chưa đo — không biết']},

  {id:'t2_why_churn', t:'text',
    q:'Lý do chính khiến khách hàng rời đi là gì?',
    h:'Dựa trên phản hồi thực tế hoặc quan sát — không cần chính xác 100%, ý kiến của bạn rất có giá trị',
    ph:'Ví dụ: Khách thường nói giá cao hơn đối thủ, hoặc dịch vụ sau bán hàng không được chú trọng...'},

  {id:'t2_best_product', t:'text',
    q:'Sản phẩm / dịch vụ nào đang mang lại lợi nhuận cao nhất cho bạn?',
    h:'Không nhất thiết là sản phẩm bán nhiều nhất — mà là sản phẩm có biên lợi nhuận cao nhất và dễ bán nhất',
    ph:'Ví dụ: Gói premium 3 tháng, hoặc dịch vụ tư vấn 1-1...'},

  {id:'t2_product_ladder', t:'choice',
    q:'Bạn có phễu sản phẩm (entry → core → premium) không?',
    h:'Phễu sản phẩm = có sản phẩm rẻ để dễ mua lần đầu, sản phẩm chính để mua thêm, sản phẩm cao cấp cho khách VIP. Giúp tăng LTV tự nhiên',
    opts:['❌ Không có — chỉ có 1 loại sản phẩm/dịch vụ','📦 Có vài mức giá nhưng chưa có logic rõ','📊 Có phễu cơ bản','🎯 Có phễu hoàn chỉnh — entry, core, premium, VIP']},

  {id:'t2_guarantee', t:'choice',
    q:'Bạn có cam kết kết quả cụ thể cho khách hàng không?',
    h:'Cam kết cụ thể = "Giảm 5kg trong 60 ngày hoặc hoàn tiền" vs cam kết mơ hồ = "Chúng tôi cam kết chất lượng tốt nhất". Cam kết cụ thể tăng tỷ lệ chốt đáng kể',
    opts:['❌ Không có','😐 Cam kết chung chung — không đo được','📋 Có cam kết nhưng không enforcement','✅ Có cam kết cụ thể, đo được và thực hiện nghiêm']},

  {id:'t2_ltv_improve', t:'text',
    q:'Bạn đang làm gì cụ thể để tăng giá trị trọn đời (LTV) của khách hàng?',
    h:'Ví dụ: gói subscription hàng tháng, chương trình thành viên, ưu đãi đặc biệt cho khách lâu năm, bundle sản phẩm...',
    ph:'Ví dụ: Chúng tôi có gói thành viên hàng tháng với ưu đãi 15%...'},

  // ══════════════════════════════════════════════
  // PHẦN E: VẬN HÀNH (7 câu)
  // ══════════════════════════════════════════════

  {id:'t2_sop_level', t:'choice',
    q:'Quy trình vận hành (SOP) hiện tại của bạn ở mức nào?',
    h:'SOP = quy trình được viết ra để ai làm cũng ra kết quả như nhau. Không có SOP = kết quả phụ thuộc vào người làm',
    opts:['❌ Chưa có — mọi thứ trong đầu hoặc làm theo kinh nghiệm','📝 Có vài tài liệu rải rác — chưa hệ thống','📋 Có SOP nhưng ít khi follow — chỉ để đó','✅ Có SOP đầy đủ và đang dùng hàng ngày']},

  {id:'t2_tech_level', t:'choice',
    q:'Mức độ ứng dụng công nghệ / phần mềm vào vận hành kinh doanh của bạn?',
    h:'Công nghệ giúp tự động hóa, giảm sai sót và tăng năng suất. Không cần dùng nhiều — nhưng cần dùng đúng',
    opts:['📵 Rất ít — chủ yếu làm tay, dùng Excel/Zalo thông thường','📱 Cơ bản — có 1–2 phần mềm chuyên biệt','💻 Trung bình — dùng nhiều công cụ, kết nối chưa tốt','🚀 Tốt — có hệ thống tích hợp, tự động hóa nhiều bước']},

  {id:'t2_error_rate', t:'choice',
    q:'Tần suất xảy ra lỗi / sự cố vận hành mỗi tuần khoảng bao nhiêu?',
    h:'Lỗi vận hành: giao hàng sai, quên khách, sai thông tin, quy trình bị bỏ bước... Mỗi lỗi tốn thời gian và ảnh hưởng trải nghiệm khách',
    opts:['Gần như không có — hệ thống rất ổn','1–2 lần/tuần — nhỏ và xử lý được nhanh','3–5 lần/tuần — đang gây khó chịu','Trên 5 lần/tuần — vận hành đang có vấn đề']},

  {id:'t2_dependency', t:'choice',
    q:'Nếu bạn vắng mặt 1 tuần không liên lạc, vận hành bị ảnh hưởng bao nhiêu %?',
    h:'Đây là chỉ số "key person risk" — mức độ rủi ro khi doanh nghiệp phụ thuộc vào 1 người. Càng thấp = hệ thống càng mạnh',
    opts:['Dưới 10% — mọi thứ vẫn chạy tốt','10–30% — có một số việc bị delay','30–60% — nhiều mảng bị ảnh hưởng','Trên 60% — gần như không hoạt động được']},

  {id:'t2_onboarding', t:'choice',
    q:'Bạn có quy trình chào đón / hướng dẫn khách hàng mới (onboarding) không?',
    h:'Onboarding tốt giúp khách hàng nhanh chóng thấy giá trị từ sản phẩm/dịch vụ của bạn — từ đó tăng tỷ lệ quay lại và giới thiệu',
    opts:['❌ Không có — khách tự xử lý','😐 Giải thích miệng — không nhất quán','📋 Có tài liệu hướng dẫn cơ bản','✅ Có quy trình onboarding bài bản — từng bước rõ ràng']},

  {id:'t2_capacity', t:'choice',
    q:'Doanh nghiệp đang chạy ở khoảng bao nhiêu % công suất tối đa?',
    h:'Công suất tối đa = số khách / đơn hàng tối đa bạn có thể phục vụ với nguồn lực hiện tại mà không mất chất lượng',
    opts:['Dưới 50% — còn rất nhiều dư địa tăng trưởng','50–70% — đang tăng trưởng ổn định','70–90% — sắp đến giới hạn, cần chuẩn bị scale','Gần 100% — đang quá tải hoặc không nhận thêm được']},

  {id:'t2_hiring', t:'choice',
    q:'Bạn đang gặp khó khăn gì nhất trong việc xây dựng đội ngũ?',
    h:'Nhân sự là bottleneck lớn nhất của hầu hết SME khi muốn scale. Xác định đúng vấn đề để có giải pháp phù hợp',
    opts:['Tuyển không ra người phù hợp','Tuyển được nhưng giữ không được','Đào tạo mất quá nhiều thời gian','Nhân viên làm không đúng yêu cầu / chất lượng','Đội ngũ hiện tại đang ổn — chưa có vấn đề lớn']},

  {id:'t2_cost_waste', t:'text',
    q:'Quy trình hoặc khoản chi phí nào bạn cảm thấy đang lãng phí nhiều nhất?',
    h:'Có thể là thời gian lặp đi lặp lại, chi phí không cần thiết, công việc không tạo ra giá trị... Thành thật là tốt nhất',
    ph:'Ví dụ: Mỗi tháng phải làm báo cáo thủ công mất 2 ngày, hoặc chi phí kho hàng đang chiếm 20% mà hàng chậm bán...'},

  // ══════════════════════════════════════════════
  // PHẦN F: MỤC TIÊU (2 câu)
  // ══════════════════════════════════════════════

  {id:'t2_goal_2026', t:'money',
    q:'Mục tiêu doanh thu bạn muốn đạt trong 12 tháng tới là bao nhiêu?',
    h:'Đây là mục tiêu thực tế bạn muốn đạt — không phải ước mơ lý tưởng. AHAYTA sẽ dùng con số này để tính khoảng cách và lộ trình cụ thể',
    ph:'3600', unit:'triệu/năm'},

  {id:'t2_biggest_blocker', t:'textarea',
    q:'Theo bạn, điểm nghẽn lớn nhất đang cản trở tăng trưởng của bạn là gì?',
    h:'Viết tự nhiên như đang kể với người tin tưởng — càng cụ thể càng tốt. Đây là input quan trọng nhất để báo cáo T2 cá nhân hóa đúng vấn đề của bạn',
    ph:'Ví dụ: Tôi đang có đủ khách nhưng lợi nhuận rất thấp vì chi phí vận hành quá cao, đặc biệt là mặt bằng và nhân sự...'},
    ]
  },

    3: {
    name:"Audit Chiến Lược Toàn Diện", color:'#18355a', colorName:'navy',
    pill:"TẦNG 3 — TOÀN DIỆN", btnCls:'btn-navy',
    loadSteps:["Xử lý toàn bộ dữ liệu chiến lược", "Phân tích Business Model Canvas đầy đủ", "Tính Five Ways với dữ liệu thực", "Audit Marketing — 14 chỉ số", "Audit Sales — 13 chỉ số", "Audit Vận hành — 14 chỉ số", "Audit Tài chính — 14 chỉ số", "Audit Nhân sự — 13 chỉ số", "Audit Sản phẩm — 13 chỉ số", "Audit Hệ thống & Quản trị — 14 chỉ số", "Xây lộ trình 90 ngày chi tiết", "Tính tác động tài chính từng vấn đề", "Tạo báo cáo chiến lược cao cấp"],
    qs:[
// ══════════════════════════════════════════════
  // PHẦN 1: MỞ ĐẦU – XÁC ĐỊNH ĐIỂM A & ĐIỂM B (8 câu)
  // ══════════════════════════════════════════════

  {id:'t3_current_revenue', t:'money',
    q:'Doanh thu trung bình mỗi tháng hiện tại? (Điểm A)',
    h:'Ước tính 3 tháng gần nhất. Nhập số triệu, ví dụ: 150 = 150tr/tháng',
    ph:'150', unit:'triệu/tháng'},

  {id:'t3_current_profit', t:'money',
    q:'Lợi nhuận thực nhận mỗi tháng sau tất cả chi phí? (Điểm A)',
    h:'Số tiền thực sự còn lại sau khi trừ hết: lương, mặt bằng, nguyên liệu, quảng cáo, lương bạn...',
    ph:'30', unit:'triệu/tháng'},

  {id:'t3_target_revenue_12month', t:'choice',
    q:'Mục tiêu doanh thu trung bình mỗi tháng sau 12 tháng tới? (Điểm B)',
    h:'Đây là mục tiêu thực tế bạn cam kết hướng đến — không phải con số lý tưởng',
    opts:['Giữ nguyên mức hiện tại','Tăng lên 1.5 lần','Tăng lên 2 lần','Tăng lên 3 lần trở lên']},

  {id:'t3_target_profit_12month', t:'choice',
    q:'Mục tiêu lợi nhuận thực nhận mỗi tháng sau 12 tháng? (Điểm B)',
    h:'Lợi nhuận mục tiêu — quan trọng hơn doanh thu, vì đây là tiền bạn thực sự nhận được',
    opts:['Giữ nguyên mức hiện tại','Tăng lên 1.5 lần','Tăng lên 2 lần','Tăng lên 3 lần trở lên']},

  {id:'t3_target_customer', t:'choice',
    q:'Mục tiêu số lượng khách hàng đang mua (active customers) sau 12 tháng?',
    h:'Khách hàng đang mua = người đã mua trong 3 tháng gần nhất',
    opts:['Giữ nguyên','Tăng 50%','Tăng gấp đôi','Tăng gấp 3 lần trở lên']},

  {id:'t3_why_want_B', t:'textarea',
    q:'Lý do thực sự khiến bạn muốn đạt được những mục tiêu trên là gì?',
    h:'Không phải câu trả lời "kinh doanh" — mà là lý do cá nhân, gia đình, cuộc sống. Câu này quyết định mức độ cam kết của bạn',
    ph:'Ví dụ: Tôi muốn có thể tự do về tài chính để dành nhiều thời gian hơn cho gia đình và không phải lo lắng về tiền bạc...'},

  {id:'t3_gap_assessment', t:'choice',
    q:'Bạn tự đánh giá khoảng cách từ Điểm A đến Điểm B hiện nay ở mức nào?',
    h:'Đánh giá thành thật — không phải để nản lòng mà để biết cần bao nhiêu nguồn lực',
    opts:['😰 Rất lớn — cần thay đổi toàn diện','😕 Lớn — cần nỗ lực đáng kể ở nhiều mảng','😐 Trung bình — cần cải thiện có trọng tâm','💪 Không quá xa — cần tối ưu một số điểm chính']},

  {id:'t3_biggest_pain_now', t:'textarea',
    q:'Điểm nghẽn và khó khăn lớn nhất đang cản trở bạn đi từ A đến B là gì?',
    h:'Mô tả cụ thể nhất có thể — đây là input quan trọng nhất để audit T3 chỉ ra giải pháp đúng chỗ',
    ph:'Ví dụ: Doanh thu đang tăng nhưng lợi nhuận không tăng vì chi phí marketing tăng liên tục mà không kiểm soát được hiệu quả...'},

  // ══════════════════════════════════════════════
  // PHẦN 2: MARKETING – TỪ A ĐẾN B (13 câu)
  // ══════════════════════════════════════════════

  {id:'t3_mkt_leads_current', t:'text',
    q:'Hiện tại mỗi tháng bạn có khoảng bao nhiêu leads (người liên hệ hỏi mua)?',
    h:'Tổng từ tất cả kênh — inbox, Zalo, điện thoại, cửa hàng, website...',
    ph:'Khoảng 120 leads/tháng'},

  {id:'t3_mkt_leads_target', t:'choice',
    q:'Mục tiêu số lượng leads mỗi tháng sau 12 tháng? (Điểm B)',
    h:'Dựa trên mục tiêu doanh thu và tỷ lệ chốt đơn hiện tại để ước tính số leads cần có',
    opts:['Giữ nguyên','Tăng 50%','Tăng gấp đôi','Tăng gấp 3 lần']},

  {id:'t3_mkt_channel_invest', t:'choice',
    q:'Kênh marketing nào bạn muốn đầu tư và phát triển mạnh nhất trong 12 tháng tới?',
    h:'Không nhất thiết là kênh đang tốt nhất — mà là kênh bạn thấy còn nhiều tiềm năng chưa khai thác',
    opts:['Facebook / Instagram Ads','Google Ads / SEO','Zalo / Zalo Ads','TikTok / YouTube content','Referral / Word of mouth','Sàn TMĐT','Content marketing / Thought leadership','Kênh offline / sự kiện']},

  {id:'t3_mkt_tracking', t:'choice',
    q:'Bạn có hệ thống đo lường hiệu quả từng kênh marketing không?',
    h:'Đo lường được = biết chính xác kênh nào tốn bao nhiêu tiền, mang về bao nhiêu leads và bao nhiêu đơn',
    opts:['❌ Không có — chạy theo cảm tính','📊 Đo cơ bản — biết leads từ đâu','📈 Đo khá tốt — có số liệu so sánh','✅ Đo đầy đủ — biết ROI từng kênh']},

  {id:'t3_ideal_customer', t:'text',
    q:'Mô tả ngắn gọn khách hàng mục tiêu lý tưởng của bạn là ai?',
    h:'Không phải "tất cả mọi người". Hãy mô tả đặc điểm cụ thể: ngành nghề, thu nhập, vấn đề họ đang gặp, điều họ muốn nhất',
    ph:'Ví dụ: Chủ doanh nghiệp SME 3–10 năm, doanh thu 500tr–3 tỷ/năm, đang muốn scale nhưng vận hành còn rối...'},

  {id:'t3_brand_awareness', t:'choice',
    q:'Mức độ nhận biết thương hiệu hiện nay trong khách hàng mục tiêu?',
    h:'Thành thật đánh giá — thương hiệu mạnh = khách tìm đến bạn, thương hiệu yếu = bạn phải tìm khách',
    opts:['Gần như chưa ai biết — phải giải thích nhiều','Một phần nhỏ biết — chủ yếu từ ads','Khá được biết đến trong cộng đồng ngách','Được biết đến rộng rãi — khách chủ động tìm']},

  {id:'t3_referral_current', t:'choice',
    q:'Tỷ lệ leads đến từ khách hàng cũ giới thiệu (referral) hiện chiếm bao nhiêu %?',
    h:'Referral là kênh chất lượng cao nhất và chi phí thấp nhất — tỷ lệ càng cao càng tốt',
    opts:['Dưới 10%','10–25%','25–50%','Trên 50%']},

  {id:'t3_referral_target', t:'choice',
    q:'Mục tiêu tỷ lệ leads từ referral sau 12 tháng?',
    h:'Target referral cao = đang xây thương hiệu bền vững, giảm phụ thuộc ads',
    opts:['Giữ nguyên','Tăng lên 30–40%','Tăng lên 50%','Trên 50%']},

  {id:'t3_content_frequency', t:'choice',
    q:'Tần suất tạo nội dung (content) marketing hiện tại?',
    h:'Content = bài viết, video, podcast, email... bất kỳ hình thức nào bạn dùng để thu hút khách',
    opts:['Không làm đều — đăng khi nhớ','1–2 lần/tuần','3–5 lần/tuần','Hàng ngày']},

  {id:'t3_mkt_budget_current', t:'money',
    q:'Chi phí marketing trả phí trung bình mỗi tháng hiện tại?',
    h:'Tổng tất cả kênh ads: Facebook, Google, TikTok, Zalo... Điền 0 nếu không chạy ads',
    ph:'15', unit:'triệu/tháng'},

  {id:'t3_mkt_budget_target', t:'choice',
    q:'Bạn sẵn sàng tăng ngân sách marketing lên mức nào để đạt mục tiêu Điểm B?',
    h:'Đầu tư marketing hợp lý khi ROI > 1 — tức là mỗi đồng bỏ vào mang về nhiều hơn 1 đồng',
    opts:['Giữ nguyên','Tăng 30–50%','Tăng 50–100%','Tăng trên 100% — sẵn sàng đầu tư mạnh']},

  {id:'t3_mkt_barrier', t:'choice',
    q:'Rào cản lớn nhất hiện nay của marketing là gì?',
    h:'Chọn 1 rào cản đang cản trở nhiều nhất — không phải tất cả những gì chưa tốt',
    opts:['Thiếu ngân sách','Không biết kênh nào hiệu quả','Thiếu nhân sự làm marketing','Không đo lường được kết quả','Nội dung / creative chưa tốt']},

  {id:'t3_competitive_position', t:'choice',
    q:'Vị trí cạnh tranh của bạn so với đối thủ chính trong thị trường ngách hiện nay?',
    h:'Biết mình đang ở đâu trong thị trường giúp xác định chiến lược đúng — đuổi theo hay dẫn đầu hay tạo thị trường mới',
    opts:['🥉 Đang theo sau — đối thủ mạnh hơn đáng kể','🥈 Ngang bằng — cạnh tranh sát nút','🥇 Dẫn đầu trong phân khúc của mình','🌟 Tạo ra thị trường riêng — ít đối thủ trực tiếp']},

  // ══════════════════════════════════════════════
  // PHẦN 3: BÁN HÀNG & CHỐT ĐƠN – TỪ A ĐẾN B (11 câu)
  // ══════════════════════════════════════════════

  {id:'t3_conversion_current', t:'slider',
    q:'Tỷ lệ chốt đơn từ lead thành khách mua thực sự hiện tại?',
    h:'Ví dụ: 100 người hỏi, 25 người mua = 25%. Ước tính cũng được — quan trọng là có con số để cải thiện',
    min:1, max:70, def:20, unit:'%'},

  {id:'t3_conversion_target', t:'choice',
    q:'Mục tiêu tỷ lệ chốt đơn sau 12 tháng? (Điểm B)',
    h:'Tăng tỷ lệ chốt 10% = tăng doanh thu 10% mà không cần thêm 1 đồng marketing',
    opts:['Giữ nguyên','Tăng 10–15%','Tăng 15–25%','Tăng trên 25%']},

  {id:'t3_sales_cycle_current', t:'choice',
    q:'Thời gian trung bình từ lúc khách liên hệ đến khi chốt đơn?',
    h:'Chu kỳ bán hàng ngắn = xoay vốn nhanh và ít rủi ro mất khách trong quá trình',
    opts:['Trong ngày hoặc 1–3 ngày','4–7 ngày','1–2 tuần','Hơn 2 tuần']},

  {id:'t3_sales_script', t:'choice',
    q:'Bạn có kịch bản tư vấn / bán hàng chuẩn hóa không?',
    h:'Kịch bản chuẩn = mọi nhân viên đều xử lý theo cùng một quy trình, bao gồm cách xử lý từ chối phổ biến',
    opts:['❌ Không có','📝 Có nhưng chưa hoàn chỉnh','📋 Có và được dùng','✅ Có chuẩn + đào tạo thường xuyên']},

  {id:'t3_upsell_current', t:'choice',
    q:'Tỷ lệ khách mua thêm (upsell) hiện nay khoảng bao nhiêu %?',
    h:'Khách đã mua rồi mua thêm = nguồn tăng doanh thu dễ nhất và chi phí thấp nhất',
    opts:['Dưới 10%','10–20%','20–40%','Trên 40%']},

  {id:'t3_upsell_target', t:'choice',
    q:'Mục tiêu tỷ lệ upsell sau 12 tháng? (Điểm B)',
    h:'Nếu tỷ lệ upsell tăng từ 10% lên 30% = tăng 20% doanh thu từ khách cũ',
    opts:['Giữ nguyên','Tăng lên 25%','Tăng lên 40%','Tăng trên 40%']},

  {id:'t3_price_last_increase', t:'choice',
    q:'Lần cuối bạn tăng giá sản phẩm/dịch vụ là khi nào?',
    h:'Không tăng giá khi chi phí tăng = biên lợi nhuận đang giảm dần mà bạn không để ý',
    opts:['Chưa từng tăng giá','Hơn 2 năm trước','1–2 năm trước','Trong 12 tháng gần đây']},

  {id:'t3_pricing_method', t:'choice',
    q:'Bạn định giá chủ yếu theo cơ sở nào?',
    h:'Định giá theo giá trị mang lại = có thể tính giá cao hơn mà khách vẫn thấy xứng đáng',
    opts:['💰 Theo chi phí + % lãi','🏪 Theo đối thủ','💎 Theo giá trị mang lại cho khách','🤔 Theo cảm tính']},

  {id:'t3_sales_team_performance', t:'choice',
    q:'Hiệu suất giữa các nhân viên bán hàng có chênh lệch lớn không?',
    h:'Chênh lệch lớn = chưa có hệ thống, phụ thuộc vào cá nhân. Cần chuẩn hóa để mọi người đều đạt kết quả tốt',
    opts:['Không chênh lệch đáng kể','Chênh lệch nhỏ','Chênh lệch khá lớn','Rất lớn — 1–2 người làm ra gần hết doanh thu']},

  {id:'t3_sales_barrier', t:'choice',
    q:'Rào cản lớn nhất trong bán hàng hiện nay là gì?',
    h:'Chọn điểm đang cản trở nhiều nhất để báo cáo tập trung giải pháp đúng chỗ',
    opts:['Kỹ năng chốt sale của đội ngũ còn yếu','Không có kịch bản bán hàng chuẩn','Khách hàng hay mặc cả / so sánh giá','Quy trình bán hàng dài dòng phức tạp','Thiếu urgency — khách không có động lực mua ngay']},

  {id:'t3_sales_goal_B', t:'choice',
    q:'Mục tiêu chính của bộ phận bán hàng trong 12 tháng tới là gì?',
    h:'Chọn 1 mục tiêu ưu tiên nhất — tập trung vào 1 điểm thường hiệu quả hơn làm nhiều thứ cùng lúc',
    opts:['Tăng số lượng đơn hàng','Tăng giá trị đơn hàng (AOV)','Tăng tỷ lệ chốt đơn','Tăng tỷ lệ bán thêm (upsell)']},

  // ══════════════════════════════════════════════
  // PHẦN 4: VẬN HÀNH & QUY TRÌNH – TỪ A ĐẾN B (13 câu)
  // ══════════════════════════════════════════════

  {id:'t3_ops_dependency', t:'choice',
    q:'Vận hành doanh nghiệp hiện tại phụ thuộc vào bạn đến mức nào? (Điểm A)',
    h:'Thành thật nhất có thể — đây là chỉ số quan trọng nhất để đánh giá khả năng mở rộng',
    opts:['🔴 Hoàn toàn phụ thuộc vào tôi — tôi nghỉ là dừng','🟡 Phụ thuộc khá nhiều vào tôi','🟢 Có hệ thống — nhân viên tự làm được phần lớn','⭐ Gần như tự chạy — tôi chỉ theo dõi và ra quyết định lớn']},

  {id:'t3_ops_dependency_target', t:'choice',
    q:'Sau 12 tháng, bạn muốn mức phụ thuộc vào bản thân ở mức nào? (Điểm B)',
    h:'Mục tiêu này quyết định bạn cần đầu tư vào hệ thống và con người nhiều đến đâu',
    opts:['Vẫn phụ thuộc nhiều — chưa sẵn sàng thay đổi','Giảm xuống mức trung bình','Chỉ còn phụ thuộc nhẹ — đội ngũ tự xử lý hầu hết','Gần như không phụ thuộc — doanh nghiệp tự vận hành']},

  {id:'t3_sop_current', t:'choice',
    q:'Quy trình vận hành (SOP) hiện tại ở mức nào? (Điểm A)',
    h:'SOP = quy trình được viết ra để ai làm cũng ra kết quả như nhau. Không có SOP = phụ thuộc vào người',
    opts:['❌ Chưa có tài liệu nào — mọi thứ trong đầu','📝 Có vài tài liệu rải rác — chưa hệ thống','📋 Có SOP nhưng nhân viên ít tuân thủ','✅ Có SOP đầy đủ — đội ngũ dùng hàng ngày']},

  {id:'t3_sop_target', t:'choice',
    q:'Mục tiêu về quy trình SOP sau 12 tháng? (Điểm B)',
    h:'SOP tốt = kết quả nhất quán dù ai làm = doanh nghiệp có thể mở rộng mà không mất kiểm soát chất lượng',
    opts:['Có SOP cơ bản cho các quy trình chính','Có SOP đầy đủ cho hầu hết quy trình','Có SOP chuẩn hóa và đội ngũ tuân thủ tốt','Có SOP + hệ thống kiểm tra chất lượng tự động']},

  {id:'t3_error_rate_current', t:'choice',
    q:'Tần suất lỗi / sự cố vận hành trung bình mỗi tuần hiện nay? (Điểm A)',
    h:'Lỗi vận hành: giao nhầm, quên khách, sai thông tin, bỏ bước quy trình... Mỗi lỗi tốn thời gian và ảnh hưởng trải nghiệm khách',
    opts:['Gần như không có','1–2 lần/tuần','3–5 lần/tuần','Trên 5 lần/tuần']},

  {id:'t3_error_rate_target', t:'choice',
    q:'Mục tiêu tần suất lỗi / sự cố sau 12 tháng? (Điểm B)',
    opts:['Gần như không có','Dưới 1 lần/tuần','1–2 lần/tuần','Chấp nhận ở mức thấp']},

  {id:'t3_tools_current', t:'choice',
    q:'Mức độ ứng dụng công nghệ / phần mềm trong vận hành hiện tại?',
    h:'Không cần dùng nhiều tool — quan trọng là dùng đúng và khai thác hiệu quả',
    opts:['📵 Rất ít — chủ yếu làm tay, Excel, Zalo cơ bản','📱 Cơ bản — có 1–2 phần mềm chuyên biệt','💻 Trung bình — nhiều tool nhưng chưa kết nối','🚀 Tốt — hệ thống tích hợp và tự động hóa nhiều bước']},

  {id:'t3_automation_target', t:'choice',
    q:'Mục tiêu tự động hóa quy trình sau 12 tháng? (Điểm B)',
    h:'Tự động hóa đúng chỗ = giảm nhân lực cho công việc lặp đi lặp lại, tập trung nhân lực vào việc tạo giá trị',
    opts:['Giữ nguyên mức hiện tại','Tự động hóa một số quy trình cơ bản','Tự động hóa 50% quy trình chính','Tự động hóa trên 70% quy trình']},

  {id:'t3_capacity_current', t:'choice',
    q:'Doanh nghiệp đang chạy ở khoảng bao nhiêu % công suất tối đa? (Điểm A)',
    h:'Công suất tối đa = số khách/đơn tối đa bạn có thể phục vụ với nguồn lực hiện tại mà không mất chất lượng',
    opts:['Dưới 50% — còn nhiều dư địa','50–70%','70–90% — sắp đến giới hạn','Gần 100% — đang quá tải']},

  {id:'t3_capacity_target', t:'choice',
    q:'Mục tiêu % công suất sử dụng sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Tăng lên 70–80%','Tăng lên 85–95%','Đạt gần 100% hiệu suất']},

  {id:'t3_onboarding_current', t:'choice',
    q:'Quy trình tiếp đón khách hàng mới (onboarding) hiện tại ở mức nào?',
    h:'Onboarding tốt = khách nhanh thấy giá trị → tăng tỷ lệ quay lại và giới thiệu',
    opts:['❌ Không có','😐 Giải thích miệng — không nhất quán','📋 Có tài liệu cơ bản','✅ Có quy trình bài bản từng bước']},

  {id:'t3_onboarding_target', t:'choice',
    q:'Mục tiêu quy trình onboarding khách hàng sau 12 tháng?',
    opts:['Giữ nguyên','Có tài liệu hướng dẫn chuẩn','Có quy trình bài bản','Có quy trình tự động + theo dõi kết quả']},

  {id:'t3_ops_barrier', t:'choice',
    q:'Rào cản lớn nhất trong vận hành hiện nay là gì?',
    opts:['Thiếu quy trình chuẩn hóa','Phụ thuộc quá nhiều vào cá nhân chủ chốt','Công cụ quản lý chưa đủ tốt','Nhân viên thiếu kỹ năng / chưa được đào tạo đủ','Chi phí vận hành quá cao']},

  {id:'t3_ops_goal_B', t:'choice',
    q:'Mục tiêu chính về vận hành trong 12 tháng tới?',
    opts:['Giảm phụ thuộc vào bản thân','Giảm tỷ lệ lỗi và sự cố','Tăng tốc độ vận hành','Tăng khả năng mở rộng quy mô mà không tăng rủi ro']},

  // ══════════════════════════════════════════════
  // PHẦN 5: TÀI CHÍNH & LỢI NHUẬN – TỪ A ĐẾN B (11 câu)
  // ══════════════════════════════════════════════

  {id:'t3_gross_margin_current', t:'choice',
    q:'Biên lợi nhuận gộp (gross margin) hiện tại khoảng bao nhiêu %? (Điểm A)',
    h:'Gross margin = (Doanh thu - Chi phí trực tiếp) / Doanh thu. Chi phí trực tiếp: nguyên liệu, nhân công sản xuất, giao hàng trực tiếp',
    opts:['Dưới 30%','30–50%','50–70%','Trên 70%','Chưa tính được']},

  {id:'t3_gross_margin_target', t:'choice',
    q:'Mục tiêu biên lợi nhuận gộp sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Tăng 5–10%','Tăng 10–20%','Tăng trên 20%']},

  {id:'t3_fixed_cost_current', t:'money',
    q:'Tổng chi phí cố định mỗi tháng hiện tại?',
    h:'Bao gồm: thuê mặt bằng, lương cố định, khấu hao, phần mềm định kỳ... Nhập số triệu',
    ph:'80', unit:'triệu/tháng'},

  {id:'t3_fixed_cost_target', t:'choice',
    q:'Mục tiêu kiểm soát chi phí cố định sau 12 tháng?',
    opts:['Giữ nguyên','Giảm 10–20%','Giảm 20–30%','Tăng có kiểm soát để hỗ trợ mở rộng']},

  {id:'t3_cashflow_current', t:'choice',
    q:'Dòng tiền thực tế trong 6 tháng gần nhất ở mức nào? (Điểm A)',
    h:'Dòng tiền ≠ lợi nhuận. Nhiều doanh nghiệp lãi trên sổ nhưng thiếu tiền mặt để hoạt động',
    opts:['💪 Thừa tiền mặt thường xuyên','😐 Cân bằng — đủ xài','😰 Thiếu tiền mặt một số tháng','🔴 Thường xuyên thiếu tiền mặt']},

  {id:'t3_cashflow_target', t:'choice',
    q:'Mục tiêu dòng tiền sau 12 tháng? (Điểm B)',
    opts:['Thừa tiền mặt ổn định','Cân bằng tốt hơn hiện tại','Giảm mạnh tình trạng thiếu tiền mặt']},

  {id:'t3_debt_current', t:'money',
    q:'Tổng nợ vay (ngân hàng + nợ ngoài) hiện tại?',
    h:'Điền 0 nếu không có nợ. Nợ ảnh hưởng trực tiếp đến dòng tiền và khả năng đầu tư',
    ph:'0', unit:'triệu'},

  {id:'t3_debt_target', t:'choice',
    q:'Mục tiêu về nợ vay sau 12 tháng?',
    opts:['Giữ nguyên hoặc trả dần','Giảm mạnh nợ vay','Tăng nợ vay có kiểm soát để đầu tư mở rộng']},

  {id:'t3_financial_report', t:'choice',
    q:'Bạn có báo cáo tài chính chi tiết hàng tháng không?',
    h:'P&L hàng tháng = công cụ ra quyết định quan trọng nhất. Không có P&L = lái xe trong bóng tối',
    opts:['❌ Không có','📝 Chỉ ước tính trong đầu','📊 Có báo cáo cơ bản','✅ Có báo cáo đầy đủ — xem hàng tháng']},

  {id:'t3_financial_barrier', t:'choice',
    q:'Rào cản lớn nhất về tài chính hiện nay là gì?',
    opts:['Biên lợi nhuận thấp','Dòng tiền không ổn định','Chi phí cao khó kiểm soát','Không có báo cáo tài chính rõ ràng','Nợ vay nhiều ảnh hưởng dòng tiền']},

  {id:'t3_financial_goal_B', t:'choice',
    q:'Mục tiêu tài chính quan trọng nhất trong 12 tháng tới?',
    opts:['Tăng lợi nhuận thực nhận','Cải thiện và ổn định dòng tiền','Giảm chi phí không cần thiết','Giảm nợ vay']},

  // ══════════════════════════════════════════════
  // PHẦN 6: NHÂN SỰ & LÃNH ĐẠO – TỪ A ĐẾN B (13 câu)
  // ══════════════════════════════════════════════

  {id:'t3_team_size_current', t:'choice',
    q:'Đội ngũ hiện tại có bao nhiêu người? (Điểm A)',
    h:'Bao gồm nhân viên toàn thời gian và bán thời gian',
    opts:['1–5 người','6–15 người','16–30 người','31–50 người','Trên 50 người']},

  {id:'t3_team_size_target', t:'choice',
    q:'Mục tiêu quy mô đội ngũ sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Tăng 30–50%','Tăng gấp đôi','Tăng hơn gấp đôi']},

  {id:'t3_turnover_current', t:'choice',
    q:'Tỷ lệ nhân viên nghỉ việc trong 12 tháng qua? (Điểm A)',
    h:'Turnover cao = tốn kém vì phải tuyển và đào tạo lại liên tục. Chuẩn ngành dịch vụ SME VN: dưới 25%',
    opts:['Dưới 10%','10–25%','25–50%','Trên 50%']},

  {id:'t3_turnover_target', t:'choice',
    q:'Mục tiêu tỷ lệ nghỉ việc sau 12 tháng? (Điểm B)',
    opts:['Dưới 10%','10–15%','15–20%','Dưới 25% là chấp nhận được']},

  {id:'t3_kpi_system', t:'choice',
    q:'Bạn có hệ thống KPI rõ ràng cho nhân viên không?',
    h:'KPI rõ ràng = nhân viên biết mình cần làm gì, đạt gì, được thưởng ra sao. Thiếu KPI = mơ hồ và hiệu suất thấp',
    opts:['❌ Không có','📝 Có nhưng đơn giản','📊 Có và theo dõi định kỳ','✅ Có KPI tốt — gắn với thưởng/phạt rõ ràng']},

  {id:'t3_training_system', t:'choice',
    q:'Hệ thống đào tạo nhân viên mới hiện tại ở mức nào?',
    h:'Đào tạo tốt = nhân viên mới nhanh chóng đóng góp, không phụ thuộc vào "học từ đồng nghiệp"',
    opts:['❌ Không có — tự học','👀 Học qua quan sát người khác','📋 Có tài liệu cơ bản','✅ Có quy trình onboarding chuẩn']},

  {id:'t3_training_target', t:'choice',
    q:'Mục tiêu hệ thống đào tạo sau 12 tháng? (Điểm B)',
    opts:['Có onboarding tài liệu cơ bản','Có quy trình đào tạo chuẩn hóa','Có hệ thống đào tạo bài bản + đánh giá']},

  {id:'t3_leadership_time', t:'choice',
    q:'Hiện tại bạn dành bao nhiêu % thời gian cho công việc lãnh đạo & chiến lược? (Điểm A)',
    h:'Lãnh đạo & chiến lược = hoạch định, phát triển người, xây văn hóa, kết nối đối tác. Không phải làm việc trực tiếp',
    opts:['Dưới 20% — phần lớn thời gian làm việc tay chân','20–40%','40–60%','Trên 60%']},

  {id:'t3_leadership_target', t:'choice',
    q:'Mục tiêu % thời gian dành cho lãnh đạo & chiến lược sau 12 tháng? (Điểm B)',
    h:'Chủ doanh nghiệp hiệu quả nên dành 50%+ thời gian cho chiến lược, không phải vận hành',
    opts:['Dưới 30%','30–50%','50–70%','Trên 70%']},

  {id:'t3_hr_barrier', t:'choice',
    q:'Rào cản lớn nhất về nhân sự hiện nay là gì?',
    opts:['Khó tuyển được người giỏi phù hợp','Tỷ lệ nghỉ việc cao — giữ chân khó','Nhân viên thiếu kỹ năng cần thiết','Lương thưởng chưa cạnh tranh','Văn hóa đội ngũ chưa gắn kết']},

  {id:'t3_hr_goal_B', t:'choice',
    q:'Mục tiêu chính về nhân sự trong 12 tháng tới?',
    opts:['Giảm tỷ lệ nghỉ việc','Xây đội ngũ mạnh hơn và độc lập hơn','Giảm thời gian quản lý nhân sự của bạn','Tăng năng suất và kết quả của đội ngũ']},

  {id:'t3_succession_current', t:'choice',
    q:'Bạn có kế hoạch kế thừa cho các vị trí chủ chốt không?',
    h:'Kế hoạch kế thừa = có người sẵn sàng thay thế vị trí quan trọng nếu cần. Giảm rủi ro phụ thuộc cá nhân',
    opts:['❌ Không có','💭 Có trong đầu nhưng chưa viết ra','🔨 Đang xây dựng','✅ Có kế hoạch rõ ràng và người được chuẩn bị']},

  {id:'t3_culture_current', t:'choice',
    q:'Văn hóa doanh nghiệp hiện tại bạn đánh giá ở mức nào?',
    h:'Văn hóa mạnh = nhân viên biết mình đang xây gì, làm việc vì lý do lớn hơn lương tháng',
    opts:['Chưa có văn hóa rõ ràng','Có nhưng chưa nhất quán','Khá tốt — đội ngũ gắn kết','Mạnh — nhân viên tự hào và giới thiệu người khác vào']},

  // ══════════════════════════════════════════════
  // PHẦN 7: SẢN PHẨM & GIÁ TRỊ – TỪ A ĐẾN B (12 câu)
  // ══════════════════════════════════════════════

  {id:'t3_best_product_current', t:'text',
    q:'Sản phẩm / dịch vụ nào đang mang lại lợi nhuận cao nhất cho bạn hiện nay?',
    h:'Không nhất thiết là sản phẩm bán nhiều nhất — mà là sản phẩm có biên lợi nhuận cao nhất và dễ bán nhất',
    ph:'Ví dụ: Gói tư vấn premium 3 tháng, hoặc sản phẩm X biên lợi nhuận 60%...'},

  {id:'t3_product_ladder_current', t:'choice',
    q:'Hiện tại bạn có phễu sản phẩm (entry → core → premium) không?',
    h:'Phễu sản phẩm giúp khách dễ bắt đầu với sản phẩm rẻ hơn, rồi nâng cấp dần — tăng LTV tự nhiên',
    opts:['❌ Không có — chỉ có 1 loại','📦 Có vài mức giá nhưng chưa rõ logic','📊 Có phễu cơ bản','🎯 Có phễu hoàn chỉnh — entry, core, premium, VIP']},

  {id:'t3_product_ladder_target', t:'choice',
    q:'Mục tiêu về phễu sản phẩm sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Xây dựng phễu cơ bản','Hoàn thiện phễu rõ ràng','Có phễu tối ưu với upsell tự động']},

  {id:'t3_aov_current', t:'money',
    q:'Giá trị đơn hàng trung bình (AOV) hiện tại?',
    h:'Tổng doanh thu tháng ÷ số đơn hàng = AOV. Tăng AOV là cách tăng doanh thu mà không cần thêm khách',
    ph:'2.5', unit:'triệu/đơn'},

  {id:'t3_aov_target', t:'choice',
    q:'Mục tiêu AOV sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Tăng 20–30%','Tăng 30–50%','Tăng trên 50%']},

  {id:'t3_guarantee_current', t:'choice',
    q:'Bạn có cam kết kết quả cụ thể và đo được cho khách hàng không?',
    h:'Cam kết cụ thể = "giảm 5kg trong 60 ngày hoặc hoàn tiền" vs mơ hồ = "cam kết chất lượng tốt nhất". Cam kết cụ thể tăng tỷ lệ chốt đáng kể',
    opts:['❌ Không có','😐 Cam kết chung chung — không đo được','📋 Có nhưng không execution','✅ Có cam kết cụ thể, đo được và thực hiện nghiêm']},

  {id:'t3_guarantee_target', t:'choice',
    q:'Mục tiêu về cam kết kết quả sau 12 tháng? (Điểm B)',
    opts:['Giữ nguyên','Xây dựng cam kết rõ ràng hơn','Có cam kết đo được và quảng bá rộng','Sử dụng cam kết như vũ khí bán hàng chính']},

  {id:'t3_differentiation', t:'text',
    q:'Điều gì làm sản phẩm / dịch vụ của bạn khác biệt so với đối thủ? (1–2 câu)',
    h:'Nếu không thể trả lời ngay trong 30 giây, đó là dấu hiệu chưa có điểm khác biệt rõ ràng — và đang cạnh tranh bằng giá',
    ph:'Ví dụ: Chúng tôi là dịch vụ X duy nhất tại khu vực Y cam kết kết quả trong 30 ngày...'},

  {id:'t3_differentiation_target', t:'choice',
    q:'Mục tiêu về điểm khác biệt cạnh tranh sau 12 tháng?',
    opts:['Giữ nguyên điểm khác biệt hiện tại','Làm rõ và truyền thông mạnh hơn','Tạo thêm điểm khác biệt mới','Xây lợi thế cạnh tranh bền vững khó bị copy']},

  {id:'t3_feedback_current', t:'choice',
    q:'Phản hồi chung của khách hàng sau khi sử dụng sản phẩm / dịch vụ?',
    h:'Đánh giá thành thật dựa trên feedback thực tế — không phải cảm nhận chủ quan',
    opts:['Phần lớn hài lòng — ít phàn nàn','Hài lòng nhưng ít chủ động giới thiệu','Nhiều người rất hài lòng và giới thiệu','Xuất sắc — nhiều đánh giá 5 sao và giới thiệu tự nhiên']},

  {id:'t3_new_product_plan', t:'choice',
    q:'Bạn có kế hoạch ra sản phẩm / dịch vụ mới trong 12 tháng tới không?',
    h:'Sản phẩm mới nên được kiểm chứng nhu cầu trước khi đầu tư lớn vào phát triển',
    opts:['❌ Không có','🤔 Đang cân nhắc','📋 Có ý tưởng sơ bộ','🗺️ Có lộ trình sản phẩm rõ ràng']},

  {id:'t3_moat', t:'text',
    q:'Lợi thế cạnh tranh nào của bạn khó bị đối thủ copy nhất?',
    h:'Moat (hào phòng thủ): có thể là thương hiệu, cộng đồng khách hàng trung thành, quy trình độc quyền, mối quan hệ, bằng sáng chế, địa điểm... Doanh nghiệp không có moat = luôn bị đe dọa',
    ph:'Ví dụ: Mối quan hệ 10 năm với 500 khách hàng trung thành, hoặc quy trình sản xuất độc quyền...'},

  {id:'t3_product_barrier', t:'choice',
    q:'Rào cản lớn nhất về sản phẩm / dịch vụ hiện nay là gì?',
    opts:['Sản phẩm chưa có điểm khác biệt rõ ràng','Biên lợi nhuận thấp','Khó bán thêm / nâng cấp cho khách cũ','Phản hồi khách hàng chưa đủ tốt','Chưa có sản phẩm mới để phát triển']},

  // ══════════════════════════════════════════════
  // PHẦN 8: KIỂM TRA CHÉO, RÀO CẢN & COACHING (9 câu)
  // ══════════════════════════════════════════════

  {id:'t3_risk_main', t:'choice',
    q:'Rủi ro bên ngoài lớn nhất đang đe dọa doanh nghiệp của bạn hiện nay?',
    h:'Rủi ro bên ngoài = những gì nằm ngoài tầm kiểm soát của bạn nhưng có thể ảnh hưởng lớn. Nhận diện sớm để chuẩn bị phương án dự phòng',
    opts:['Đối thủ cạnh tranh ngày càng mạnh','Chi phí quảng cáo tăng — khó kiểm soát','Thay đổi chính sách / quy định ngành','Kinh tế khó khăn — sức mua giảm','Phụ thuộc vào 1–2 nhà cung cấp hoặc đối tác chính']},

  {id:'t3_energy_level', t:'choice',
    q:'Mức độ năng lượng và động lực của bạn với doanh nghiệp hiện nay?',
    h:'Câu hỏi này quan trọng hơn bạn nghĩ. Người lãnh đạo kiệt sức = doanh nghiệp không thể phát triển bền vững',
    opts:['🔥 Rất cao — hào hứng và tràn đầy động lực','😊 Tốt — vẫn thích và cảm thấy ý nghĩa','😐 Trung bình — đang mệt nhưng vẫn tiếp tục','😔 Thấp — đang cảm thấy kiệt sức hoặc mất phương hướng']},

  {id:'t3_A_summary', t:'choice',
    q:'Sau khi hoàn thành toàn bộ, bạn đánh giá thực trạng doanh nghiệp (Điểm A) ở mức nào?',
    h:'Tổng kết thành thật — không phán xét, chỉ để xác định xuất phát điểm chính xác',
    opts:['Rất yếu — cần thay đổi toàn diện','Yếu ở nhiều khâu — cần cải thiện đồng bộ','Trung bình — cần tối ưu có trọng tâm','Khá tốt — cần tăng tốc và mở rộng']},

  {id:'t3_B_clarity', t:'choice',
    q:'Sau khi trả lời toàn bộ, mục tiêu Điểm B của bạn đã rõ ràng đến mức nào?',
    h:'Mục tiêu rõ ràng = có con số cụ thể, deadline cụ thể, biết mình cần làm gì để đạt',
    opts:['Vẫn còn mơ hồ — cần làm rõ hơn','Rõ hơn sau khi trả lời — nhưng vẫn thiếu chi tiết','Khá rõ ràng — có hướng đi cụ thể','Rất rõ — có con số và kế hoạch trong đầu']},

  {id:'t3_top3_barrier', t:'textarea',
    q:'Top 3 rào cản lớn nhất đang ngăn bạn đi từ Điểm A đến Điểm B là gì?',
    h:'Liệt kê ngắn gọn — không cần giải thích dài. 3 rào cản thực sự, không phải những gì bạn nghĩ người khác muốn nghe',
    ph:'1. ...\n2. ...\n3. ...'},

  {id:'t3_readiness_change', t:'choice',
    q:'Bạn sẵn sàng thay đổi mạnh để đạt Điểm B đến mức nào?',
    h:'Không có câu trả lời đúng sai — chỉ để báo cáo đề xuất lộ trình phù hợp với mức độ sẵn sàng thực tế của bạn',
    opts:['🔥 Sẵn sàng hành động ngay lập tức','⏰ Sẵn sàng trong 1 tháng tới','🤔 Cần thêm thông tin và kế hoạch chi tiết','😴 Chưa sẵn sàng — đang tìm hiểu thêm']},

  {id:'t3_support_needed', t:'choice',
    q:'Bạn cần hỗ trợ ở mức độ nào để vượt qua rào cản và đạt mục tiêu?',
    h:'Hiểu đúng nhu cầu hỗ trợ giúp AHAYTA đề xuất đúng loại giải pháp — không phải "bán" gói nào cũng được',
    opts:['Tự làm được theo hướng dẫn chi tiết','Cần tư vấn định hướng 1–2 lần','Cần người đồng hành sát sao trong 3–6 tháng','Cần hỗ trợ toàn diện với cam kết kết quả rõ ràng']},

  {id:'t3_coaching_consider', t:'choice',
    q:'Bạn có quan tâm đến Coaching 1-1 để xây lộ trình cụ thể từ A đến B không?',
    h:'Coaching 1-1 với Thai Thuong Hoang Huynh: 3 buổi × 2 tiếng, làm việc trực tiếp trên dữ liệu thực của doanh nghiệp bạn',
    opts:['Không quan tâm lúc này','Quan tâm nhưng cần xem báo cáo trước','Rất quan tâm — muốn tìm hiểu thêm','Muốn đặt lịch ngay']},

  {id:'t3_focus_90days', t:'choice',
    q:'Nếu chỉ được chọn 1 việc để tập trung 100% trong 90 ngày tới, bạn chọn gì?',
    h:'Câu hỏi này không có đáp án đúng sai — nó chỉ tiết lộ đâu là ưu tiên thực sự của bạn sau khi nhìn toàn cảnh',
    opts:['Tăng leads và cải thiện marketing','Tăng tỷ lệ chốt đơn và doanh thu','Xây hệ thống giữ chân khách hàng và tăng LTV','Chuẩn hóa vận hành và giảm phụ thuộc vào tôi','Tăng biên lợi nhuận và tối ưu chi phí','Xây đội ngũ mạnh hơn và độc lập hơn']},

  {id:'t3_biggest_insight', t:'textarea',
    q:'Điều quan trọng nhất bạn nhận ra về doanh nghiệp mình sau khi hoàn thành bộ câu hỏi này là gì?',
    h:'Thường là insight sâu nhất — và thường là điều bạn biết từ lâu nhưng chưa dám nhìn thẳng vào',
    ph:'Ví dụ: Tôi nhận ra mình đang làm marketing nhiều nhưng chưa bao giờ đo lường được hiệu quả thực sự...'},

  {id:'t3_biggest_surprise', t:'text',
    q:'Điều bất ngờ nhất khi nhìn lại toàn bộ câu trả lời của mình là gì?',
    h:'Điểm mù (blind spot) thường là nơi có cơ hội hoặc rủi ro lớn nhất chưa được xử lý',
    ph:'Ví dụ: Tôi bất ngờ khi nhận ra tỷ lệ chốt đơn của mình thấp hơn nhiều so với con số tôi tưởng...'},

  {id:'t3_final_comment', t:'textarea',
    q:'Bạn có điều gì muốn chia sẻ thêm về doanh nghiệp hoặc mong muốn của mình không?',
    h:'Hoàn toàn tùy chọn — nhưng nếu có điều gì đặc biệt bạn muốn AHAYTA biết để báo cáo chính xác hơn, đây là chỗ để nói',
    ph:'Tùy chọn — bỏ qua nếu không có thêm'},

  // ── 4 CÂU BỔ SUNG — GIÁ TRỊ CAO CHO BÁO CÁO ──────────

  {id:'t3_revenue_per_employee', t:'choice',
    q:'Doanh thu trung bình mỗi nhân viên (toàn thời gian) mỗi tháng khoảng bao nhiêu?',
    h:'Chỉ số năng suất đội ngũ: Doanh thu ÷ Tổng nhân viên. Chuẩn ngành dịch vụ VN tốt: trên 50tr/người/tháng. Thấp = đang dư nhân sự hoặc đội ngũ chưa hiệu quả',
    opts:['Dưới 20 triệu/người/tháng','20–50 triệu/người/tháng','50–100 triệu/người/tháng','Trên 100 triệu/người/tháng','Chưa tính được']},

  {id:'t3_customer_concentration', t:'choice',
    q:'Top 3 khách hàng lớn nhất chiếm bao nhiêu % tổng doanh thu của bạn?',
    h:'Rủi ro tập trung: nếu 1–2 khách chiếm hơn 30% doanh thu, mất họ = khủng hoảng tức thì. Phân tán khách hàng = doanh nghiệp bền vững hơn',
    opts:['Dưới 20% — phân tán tốt','20–40% — chấp nhận được','40–60% — đang có rủi ro tập trung','Trên 60% — rất rủi ro nếu mất khách lớn']},

  {id:'t3_decision_speed', t:'choice',
    q:'Khi cần ra quyết định quan trọng (thay đổi quy trình, tuyển dụng, đầu tư...), bạn thường mất bao lâu?',
    h:'Tốc độ ra quyết định là lợi thế cạnh tranh của SME so với doanh nghiệp lớn. Ra quyết định chậm = bỏ lỡ cơ hội và làm đội ngũ mất động lực',
    opts:['Trong ngày hoặc vài ngày — hành động nhanh','1–2 tuần — cẩn thận có cân nhắc','1 tháng trở lên — rất thận trọng','Không rõ — chưa có quy trình ra quyết định']},

  {id:'t3_net_promoter', t:'choice',
    q:'Nếu gọi ngẫu nhiên 10 khách hàng hiện tại và hỏi "Bạn có giới thiệu chúng tôi cho người quen không?", khoảng mấy người nói CÓ?',
    h:'Đây là NPS thực tế — chỉ số hài lòng và trung thành quan trọng nhất. Trên 7/10 = xuất sắc. Dưới 5/10 = đang có vấn đề nghiêm trọng về trải nghiệm khách hàng',
    opts:['1–3 người (NPS thấp — đang có vấn đề)','4–5 người (NPS trung bình — cần cải thiện)','6–7 người (NPS tốt — đang đi đúng hướng)','8–10 người (NPS xuất sắc — khách hàng là đại sứ)']},
    ]
  }
};

// ─────────────────────────────────────────────────────────
// GLOBAL ALIASES — all point to same object
// ─────────────────────────────────────────────────────────
window.TIERS         = TIERS;  // primary export
window.QUESTIONS     = window.TIERS;   // alias
window.QUESTION_BANK = window.TIERS;   // alias

// Sentinel: app.js kiểm tra cờ này
window.__AHAYTA_QUESTIONS_LOADED__ = true;

console.log('[AHAYTA] questions.js loaded ✓ —',
  'T1:', window.TIERS[1]?.qs?.length, 'câu |',
  'T2:', window.TIERS[2]?.qs?.length, 'câu |',
  'T3:', window.TIERS[3]?.qs?.length, 'câu'
);
