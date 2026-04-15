# Kết nối Google Sheet — Hướng dẫn 5 phút

## Bước 1: Tạo Google Sheet

1. Mở [sheets.google.com](https://sheets.google.com) → tạo sheet mới
2. Đặt tên: `AHAYTA Leads`
3. Row 1: thêm các header sau (đúng thứ tự):
   ```
   Timestamp | Email | Tên | Tầng | Tags | Doanh thu | Lợi nhuận | Biên % | Điểm nghẽn | Kênh | Upsell | Đội nhóm | Sẵn sàng | Đầu tư | Ngành | Nguồn
   ```

## Bước 2: Tạo Apps Script

1. Trong Google Sheet → **Extensions → Apps Script**
2. Xóa code cũ, paste code sau:

```javascript
function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = JSON.parse(e.postData.contents);
    
    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.email     || '',
      data.name      || '',
      'T' + (data.tier || 1),
      data.tags      || '',
      data.revenue   || 0,
      data.profit    || 0,
      data.margin    || 0,
      data.bottleneck|| '',
      data.channel   || '',
      data.upsell    || '',
      data.team_size || '',
      data.readiness || '',
      data.invest    || '',
      data.industry  || '',
      data.source    || 'ahayta.com',
    ]);
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', msg: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Test function — chạy để kiểm tra quyền truy cập sheet
function testSetup() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  sheet.appendRow(['TEST', new Date().toISOString(), 'Setup OK']);
  Logger.log('✓ Sheet connected');
}
```

3. Bấm **Save** (Ctrl+S)

## Bước 3: Deploy

1. **Deploy → New deployment**
2. Type: **Web app**
3. Execute as: **Me**
4. Who has access: **Anyone**
5. Bấm **Deploy** → Copy URL (dạng `https://script.google.com/macros/s/...`)

## Bước 4: Gắn vào AHAYTA

Mở `config.js`, sửa:

```javascript
google_sheet: {
  enabled: true,                    // ← đổi thành true
  webhook_url: 'PASTE_URL_Ở_ĐÂY', // ← dán URL vừa copy
},
```

## Kiểm tra hoạt động

Mở web AHAYTA → làm T1 quiz → nhập email → kiểm tra Google Sheet — phải thấy 1 dòng mới với tag `lead_tier1`.

## Tags tự động

| Tag | Khi nào |
|-----|---------|
| `lead_tier1` | User nhập email xem báo cáo T1 |
| `lead_tier2` | User nhập email xem báo cáo T2 |
| `lead_tier3` | User nhập email xem báo cáo T3 |
| `paid_tier2` | User mở khóa báo cáo T2 (thanh toán xong) |
| `paid_tier3` | User mở khóa báo cáo T3 (thanh toán xong) |
| `report_unlocked` | Thêm vào cùng với paid tag |
