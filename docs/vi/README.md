# @idemcore/elements (tiếng Việt)

Ba thành phần giao diện cho biên nhận Idemcore, dạng custom element chuẩn web: chạy với mọi framework (React, Vue,
Svelte, Angular) hoặc không cần framework, qua thẻ script hoặc npm, có kiểu TypeScript.

> Trạng thái: 0.1.0. Phát hành npm khi đẩy tag `v*`, kèm npm provenance qua OIDC (workflow publish).

## Hiển thị gì

Bằng chứng trên màn hình gồm: chip xác minh, ĐẠT/KHÔNG ĐẠT (PASS/FAIL), các mã băm, mã tham chiếu,
ngày, và cách tự kiểm tra. Các trường khác của biên nhận không được hiển thị.

## Cài đặt

```sh
npm install @idemcore/elements
```

Thẻ script: build (`npm run build`) rồi tự host file `dist/idemcore-elements.min.js`.

## Bắt đầu nhanh

```html
<idemcore-badge src="/receipts/rcpt_123.json" locale="vi"></idemcore-badge>
<idemcore-receipt src="/receipts/rcpt_123.json" locale="vi"></idemcore-receipt>
<idemcore-verify-button src="/receipts/rcpt_123.json" locale="vi"></idemcore-verify-button>
<script src="/assets/idemcore-elements.min.js"><\/script>
```

```ts
import { defineElements, checkReceipt } from "@idemcore/elements";
defineElements();
const v = await checkReceipt(phanHoiApi); // { verdict: "verified" | "not_verified" | "could_not_check", ... }
```

## Thuộc tính (cả ba thành phần)

| Attribute | Property | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- | --- |
| `receipt` | `receipt` | object hoặc chuỗi JSON | | Biên nhận, hoặc phản hồi API/chia sẻ có `receipt` và `log_text`. |
| `src` | | URL | | Tải JSON biên nhận từ URL (không gửi credentials). |
| `log-src` | `logText` | URL / chuỗi | | Nhật ký token công khai; có thì kiểm tra thêm cam kết nhật ký. |
| | `keys` | JWK, mảng JWK hoặc JWKS | khóa production Idemcore đi kèm SDK | Khóa công khai tin cậy. |
| `locale` | | `en` hoặc `vi` | theo ngôn ngữ trình duyệt | Ngôn ngữ giao diện. |
| `theme` | | `light`, `dark` hoặc bỏ trống | theo hệ thống | Giao diện sáng/tối. |
| `verify-url` | | URL | `https://idemcore.net/verify` | Liên kết tự xác minh (chỉ nhận http/https). |

Riêng: `<idemcore-badge state="...">` hiện trạng thái có sẵn mà không kiểm tra; `<idemcore-verify-button mode="link">`
chỉ là liên kết tới idemcore.net/verify. Sự kiện `idemcore-verdict` trả kết quả trong `event.detail`.

## Ba trạng thái

- **Đã xác minh**: chữ ký khớp khóa tin cậy, và cam kết nhật ký khớp khi có nhật ký.
- **Không xác minh được**: phát hiện vấn đề (trường bị sửa, khóa không tin cậy, nhật ký không khớp, biên nhận sai định dạng).
- **Chưa kiểm tra được**: không có biên nhận, JSON lỗi, không tải được, hoặc trình duyệt không hỗ trợ chữ ký Ed25519.

Phần kiểm tra dùng `verifyReceipt` của SDK đã phát hành (`@idemcore/sdk` 0.5); bài test so kết quả với trình xác minh
mã nguồn mở `idemcore-verify` 0.5.1 trên các biên nhận mẫu công khai và bản bị sửa (bản bị sửa phải KHÔNG ĐẠT).

Thẻ biên nhận có thanh tiêu đề (biểu tượng Idemcore, tên thẻ, chip trạng thái), phần tóm tắt (kết quả, ngày, mã tham
chiếu kèm nút sao chép), ngăn mở rộng chứa các mã băm và chân thẻ có hướng dẫn tự kiểm tra cùng nút **Sao chép
JSON biên nhận**. Mặc định thẻ ở dạng gọn; đặt `<idemcore-receipt expanded>` để mở sẵn ngăn mã băm.

## Giao diện (theming)

Đặt biến CSS `--idemcore-*` (bg, fg, muted, border, surface, surface-border, code-bg, accent, ok-fg, ok-bg, fail-fg,
fail-bg, unk-fg, unk-bg, btn-bg, btn-fg, btn-hover, link, focus, bits, radius, radius-sm, shadow, card-width, font,
font-size, mono) và `::part(card | badge | button | result)`. Màu mặc định đạt chuẩn tương
phản WCAG AA ở cả hai giao diện.

## Trợ năng

Nút và liên kết gốc của trình duyệt (bàn phím, Enter/Space, viền focus rõ); kết quả được đọc qua `role="status"`;
lỗi dùng `role="alert"`; trạng thái tải là hiệu ứng ô vuông cam chạy theo sóng của Idemcore, có nhãn cho trình đọc màn hình;
bố cục co giãn tới 320 px.

## Ghi chú bảo mật

- Kiểm tra chạy cục bộ trong trình duyệt (WebCrypto); biên nhận không bị gửi đi, trừ khi bạn dùng `src`/`log-src`.
- Không dùng `innerHTML` hay `eval`; nội dung biên nhận hiển thị dạng văn bản.
- Chạy được với CSP chặt (`script-src 'self'; style-src 'self'`); trình duyệt cũ dùng `setStyleNonce(nonce)`.
- Huy hiệu trên một trang web là lời khẳng định của trang đó. Muốn kiểm tra độc lập, hãy tự xác minh tại
  idemcore.net/verify hoặc bằng `pip install idemcore-verify`.
