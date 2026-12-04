# Security audit — bản rà soát hiện trạng

Ngày 04/12/2026, snapshot main cfe33b6. Rà soát tài liệu/code và minh chứng cung cấp, không phải penetration test hoặc lượt npm audit mới. Không công bố giá trị credential.

| Kiểm soát | Bằng chứng / trạng thái |
|---|---|
| JWT, role theo DB, quyền sở hữu đơn | [Auth](../apps/api/src/auth), [Integration](verification/integrated-v2.7/README.md) local PASS |
| Validate, giá server, transaction, idempotency | [Orders](../apps/api/src/orders), [Payments](../apps/api/src/payments), integration local PASS |
| Header, rate limit, production config | [HTTP security](../apps/api/src/common/security/http-security.ts), [JWT config](../apps/api/src/auth/jwt-config.ts); proxy/production cần xác minh |
| Secret Scan | [Workflow](../.github/workflows/secret-scan.yml), CI gate #1 PASS; không đảm bảo mọi secret từng lộ ngoài Git được thu hồi |
| HTTPS / TLS | Ảnh web HTTPS và SQL TLS 1.3; CD #3 xác nhận HTTPS/CORS/API smoke PASS; [minh chứng](verification/production-20261204/cd-production.md) |
| DB không public trực tiếp | Chưa đạt điều kiện nghiệm thu: Docker psql từ ngoài Render kết nối thành công. Không biết allowlist hiện tại; cần tắt external access hoặc giới hạn theo kiến trúc và xác minh từ ngoài bị từ chối |
| Credential database | Đã xuất hiện trong transcript kiểm tra; chưa có bằng chứng đổi/thu hồi. Mức ưu tiên cao; không đưa transcript gốc vào Git |
| Dependency audit | Audit backend lịch sử Phase6C R2 (30/11): all 12 (1 low, 11 moderate, 0 high/critical), production 6 moderate; cần chạy lại cả web/API trên SHA phát hành, ghi mức độ và hướng xử lý, không dùng npm audit fix --force |
| JWT client | sessionStorage, rủi ro XSS; không lưu token/mật khẩu vào localStorage; cần review UI và log |
| Production payment | Thiết kế tắt cờ cho phép mô phỏng kết quả tùy ý; cần xác minh cấu hình thực tế. Vẫn là thanh toán giả lập |

## Xử lý trước nghiệm thu

1. Chủ sở hữu Render đổi/thu hồi credential đã lộ, cập nhật internal `DATABASE_URL`, kiểm tra health và menu; không reset DB. Kiểm tra lịch sử truy cập nếu có.
2. Tắt kết nối DB trực tiếp từ Internet, chỉ giữ kết nối cần thiết; xác nhận external client không truy cập được và API vẫn hoạt động. Chụp access control đã che thông tin.
3. Kiểm tra production env, CORS, HTTPS, JWT, phân quyền và log không có secret. Tắt seed sau bootstrap. Dùng tài khoản demo riêng.
4. Chạy `npm audit --json` và `npm audit --omit=dev --json` ở từng app sau `npm ci`; lưu báo cáo đã lọc, ghi thời điểm và SHA. Audit production dependencies không tương đương scan Docker image. Không tự động nâng cấp breaking version.
5. Bổ sung raw log CD/smoke đã PASS, kiểm tra rollback; cập nhật audit sau khi nhóm thực hiện. Không khẳng định an toàn tuyệt đối hoặc release đạt khi các mục trên chưa xong.
