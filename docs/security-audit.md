# Security audit — bản rà soát hiện trạng

Ngày 04/12/2026, snapshot main c343606. Tổng hợp audit và minh chứng 04/12/2026 do nhóm cung cấp; không phải penetration test. Xem [Final 1](verification/final-20261204/README.md). Không công bố giá trị credential.

| Kiểm soát | Bằng chứng / trạng thái |
|---|---|
| JWT, role theo DB, quyền sở hữu đơn | [Auth](../apps/api/src/auth), [Integration](verification/integrated-v2.7/README.md) local PASS |
| Validate, giá server, transaction, idempotency | [Orders](../apps/api/src/orders), [Payments](../apps/api/src/payments), integration local PASS |
| Header, rate limit, production config | [HTTP security](../apps/api/src/common/security/http-security.ts), [JWT config](../apps/api/src/auth/jwt-config.ts); proxy/production cần xác minh |
| Secret Scan | [Workflow](../.github/workflows/secret-scan.yml), Secret Scan #37 main PASS; không đảm bảo mọi secret từng lộ ngoài Git được thu hồi |
| HTTPS / TLS | Ảnh web HTTPS và SQL TLS 1.3; CD #3 xác nhận HTTPS/CORS/API smoke PASS; [minh chứng](verification/production-20261204/cd-production.md) |
| DB không public trực tiếp | Lịch sử: Docker psql từ ngoài Render từng kết nối. Hiện Render hiển thị External traffic not allowed; cấu hình chặn đã có bằng chứng. Cần negative test và health/menu sau khi khóa |
| Credential database | Đã xuất hiện trong transcript kiểm tra; chưa có bằng chứng đổi/thu hồi. Mức ưu tiên cao; không đưa transcript gốc vào Git |
| Dependency audit | PR #23/#24 vá cross-spawn 7.1.2: API all 12 (1 low, 11 moderate, 0 high/critical), production 6 moderate; web all 18 moderate, production 0. Audit local tại hai nhánh bản vá, mã dependency đã merge vào c343606; không tương đương audit Docker image. Không dùng npm audit fix --force |
| JWT client | sessionStorage, rủi ro XSS; không lưu token/mật khẩu vào localStorage; cần review UI và log |
| Production payment | Thiết kế tắt cờ cho phép mô phỏng kết quả tùy ý; cần xác minh cấu hình thực tế. Vẫn là thanh toán giả lập |

## Xử lý trước nghiệm thu

1. Chủ sở hữu Render đổi/thu hồi credential đã lộ, cập nhật internal `DATABASE_URL`, kiểm tra health và menu; không reset DB. Kiểm tra lịch sử truy cập nếu có.
2. Cấu hình chặn external đã ghi nhận; xác minh external client bị chặn và API vẫn hoạt động sau thay đổi.
3. Kiểm tra production env, CORS, HTTPS, JWT, phân quyền và log không có secret. Tắt seed sau bootstrap. Dùng tài khoản demo riêng.
4. Audit bằng `npm audit` và `npm audit --omit=dev` đã chạy ở từng app sau `npm ci`; lưu log đã lọc, ghi thời điểm và SHA. Audit production dependencies không tương đương scan Docker image. Không tự động nâng cấp breaking version.
5. Bổ sung raw log CD #6/smoke đã PASS, kiểm tra rollback; cập nhật audit sau khi nhóm thực hiện. Không khẳng định an toàn tuyệt đối hoặc release đạt khi các mục trên chưa xong.

## Cập nhật minh chứng ngày 04/12 — f473c2f

[Minh chứng bổ sung](verification/final-20261204-followup/README.md): DB external blocked và negative connection ở mức giao thức; API health/menu hoạt động; branch protection và CI/CD có bằng chứng. Không có bằng chứng rotation, nhóm quyết định chưa thực hiện; vẫn khuyến nghị đổi/thu hồi credential. Các mục lịch sử ở trên được giữ để truy vết; negative test và raw log hiện đã bổ sung, không coi là chứng minh an toàn tuyệt đối.

## Cập nhật sau PR #28

[CI #47 / CD #10](verification/final-20261204-release-candidate/README.md) xác nhận gate bao gồm CI và Secret Scan, API HTTPS/health/catalog/CORS và browser menu PASS tại `8d3ff13`. Credential chưa đổi; kết quả smoke không chứng minh credential đã thu hồi. Cảnh báo dependency low/moderate còn tồn tại; không suy ra image không có lỗ hổng.
