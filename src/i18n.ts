// UI strings. English and Vietnamese. Pick one with the locale attribute or option.
export type Locale = "en" | "vi";

export interface Strings {
  title: string; verified: string; notVerified: string; couldNotCheck: string; checking: string;
  pass: string; fail: string; verifyButton: string; verifyAgain: string; selfVerifyLink: string; howTo: string;
  date: string; promptHash: string; outputHash: string; outputTextHash: string; weightsHash: string; paramsHash: string;
  reference: string; copy: string; copied: string; why: string; result: string; opensNewTab: string;
  noReceipt: string; badJson: string; fetchFailed: string; noCrypto: string; error: string; notSigned: string;
  hashes: string; copyJson: string; copiedJson: string;
}

export const STRINGS: Record<Locale, Strings> = {
  en: {
    title: "Idemcore receipt", verified: "Verified", notVerified: "Not verified", couldNotCheck: "Could not check",
    checking: "Checking the receipt", pass: "PASS", fail: "FAIL", verifyButton: "Verify this receipt",
    verifyAgain: "Verify again", selfVerifyLink: "Verify at idemcore.net/verify",
    howTo: "Check it yourself: paste the receipt at idemcore.net/verify, or run the open-source verifier (pip install idemcore-verify).",
    date: "Date", promptHash: "Prompt hash", outputHash: "Output hash", outputTextHash: "Output text hash",
    weightsHash: "Weights hash", paramsHash: "Parameters hash", reference: "Reference digest",
    copy: "Copy", copied: "Copied", why: "Details", result: "Result", opensNewTab: "(opens in a new tab)",
    noReceipt: "No receipt to check.", badJson: "The receipt is not valid JSON.",
    fetchFailed: "The receipt could not be loaded.",
    noCrypto: "This browser cannot check Ed25519 signatures. Use idemcore.net/verify instead.",
    error: "Something went wrong while checking. Try again or use idemcore.net/verify.",
    notSigned: "The signature does not match a trusted key.",
    hashes: "Show cryptographic hashes", copyJson: "Copy receipt JSON", copiedJson: "JSON copied",
  },
  vi: {
    title: "Biên nhận Idemcore", verified: "Đã xác minh", notVerified: "Không xác minh được", couldNotCheck: "Chưa kiểm tra được",
    checking: "Đang kiểm tra biên nhận", pass: "ĐẠT (PASS)", fail: "KHÔNG ĐẠT (FAIL)", verifyButton: "Xác minh biên nhận này",
    verifyAgain: "Xác minh lại", selfVerifyLink: "Xác minh tại idemcore.net/verify",
    howTo: "Tự kiểm tra: dán biên nhận vào idemcore.net/verify, hoặc chạy trình xác minh mã nguồn mở (pip install idemcore-verify).",
    date: "Ngày", promptHash: "Mã băm câu hỏi", outputHash: "Mã băm đầu ra", outputTextHash: "Mã băm văn bản trả lời",
    weightsHash: "Mã băm trọng số", paramsHash: "Mã băm tham số", reference: "Mã tham chiếu",
    copy: "Sao chép", copied: "Đã chép", why: "Chi tiết", result: "Kết quả", opensNewTab: "(mở tab mới)",
    noReceipt: "Chưa có biên nhận để kiểm tra.", badJson: "Biên nhận không phải JSON hợp lệ.",
    fetchFailed: "Không tải được biên nhận.",
    noCrypto: "Trình duyệt này không kiểm tra được chữ ký Ed25519. Hãy dùng idemcore.net/verify.",
    error: "Có lỗi khi kiểm tra. Hãy thử lại hoặc dùng idemcore.net/verify.",
    notSigned: "Chữ ký không khớp với khóa tin cậy.",
    hashes: "Xem chi tiết mã băm", copyJson: "Sao chép JSON biên nhận", copiedJson: "Đã chép JSON",
  },
};

export function pickLocale(v: string | null | undefined): Locale {
  if (!v) {
    const nav = typeof navigator !== "undefined" ? navigator.language || "" : "";
    return nav.toLowerCase().startsWith("vi") ? "vi" : "en";
  }
  return v.toLowerCase().startsWith("vi") ? "vi" : "en";
}
