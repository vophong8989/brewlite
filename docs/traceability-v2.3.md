# Ma trận đối chiếu minh chứng sandbox V2.3 (bổ sung)

Ngày 30/11/2026. Giữ nguyên FR/NFR và các US/UC chính thức; bảng này bổ sung cột code/test cho review, bổ sung cho [ma trận 5 cột chính](traceability-matrix.md). Đường dẫn code tương đối với gốc API sandbox, chưa link vào main vì `apps/api/.gitkeep` là trạng thái main hiện tại.

| Yêu cầu | Code đã đối chiếu | Kiểm thử đã đạt local | Phần chưa xác nhận |
|---|---|---|---|
| FR-01 | src/products | INT-X01, products.http/service.spec | UI loading/error/empty và tích hợp FE cuối |
| FR-02 | Product.category | Chưa có lọc server | Should/Could |
| FR-03 | src/products, src/orders/dto | INT-X01, INT-T03, DTO tests | UI chọn size/topping |
| FR-04 | src/orders/dto (validate đầu vào) | DTO tests | Giỏ hàng client, lưu/khôi phục và E2E |
| FR-05 | src/auth, src/domain/validation | INT-T01, INT-T02, auth specs; RBAC/JWT logs | FE auth, production |
| FR-06 | src/orders, src/domain/pricing | INT-T03/04/05, INT-X02, orders specs; Before/After và rollback logs | UI checkout, performance ngoài tải thử |
| FR-07 | src/payments, src/domain/idempotency | INT-T06/07/08/09/10, INT-X03/04, payments specs | FE flow và E2E, không giao dịch thật |
| FR-08 | src/orders | INT-T03/06/10, orders specs | Màn hình xác nhận/lịch sử |
| FR-09 | src/staff-orders, src/orders | INT-T11, staff-orders specs, Staff HTTP/DB logs | UI polling 5s, thông báo READY, E2E |
| FR-10 | src/domain/expiry, order-status; Order.expiresAt | Unit logic, không có endpoint/job hủy | Should chưa triển khai |
| FR-11 | Order.discountAmount=0 | INT-T03, pricing | Should chưa triển khai |
| FR-12 | Không có module/model loyalty | Chưa kiểm thử | Could chưa triển khai |
| FR-13 | Product model, không có API quản lý | Chưa kiểm thử quản lý | Could chưa triển khai |
| NFR-01 | GET /products | Chưa đo p95 chuẩn | 20 request warm, deployment |
| NFR-02 | Auth/JWT/RBAC, parser, bcrypt, filter | INT-T01/02/08/10/11; RBAC/JWT logs | Rate limit, headers, env edge, HTTPS, audit, secret scan CI đầy đủ |
| NFR-03 | src/health, Prisma | INT-T12, health specs | Startup khi DB down, cold start production |
| NFR-04 | FE Sprint 1 trên main | 12 Jest lịch sử, không thuộc ZIP API này | Mobile/PWA cài đặt, Sprint 2 UI |
| NFR-05 | Dockerfile API sandbox, CI workflow trên main | PR #11 CI evidence đã merge (pass/fail ở giai đoạn cũ) | Compose, CD, production URL, full CI, deployment diagram Phong |
| NFR-06 | src/**/*.spec.ts, test/integration | 276 regression + 16 integration = 292; Swagger 21 kiểm tra live riêng | Integration CI, Playwright E2E, coverage phiên bản mới |

## Test plan thực thi

INT-T01 trùng email; T02 JWT/role/user deleted; T03 giá/snapshot; T04 atomic khi thiếu kho; T05 concurrency 40 request; T06 success; T07 failed/retry; T08 phạm vi key; T09 cạnh tranh cùng đơn; T10 key/ownership/history; T11 staff; T12 outage/recovery. X01 menu; X02 rollback sau khi trừ kho; X03 cùng key khác đơn; X04 simulate off. Các mã INT chính thức giữ nguyên. Local runner `npm run test:integration` dùng dedicated container localhost:55433, DB brewlite_integration. External CI mode dùng database riêng theo biến BREWLITE_INTEGRATION_DATABASE_URL, bỏ qua outage có chủ đích. Không ghi 16/16 CI nếu chỉ 15 ca chạy.

## Minh chứng (trong backup V2.3)

- `Integration-Regression-20261130-005000-753.txt`: 276/276, 25 suites.
- `Integration-PostgreSQL-20261130-005000-753.txt`: 16/16, 1 suite, migration mới thành công.
- `Orders-Concurrency-29-11.txt` và `Orders-Concurrency-AFTER-FIX-29-11.txt`: 1/12 trước sửa và 18/18 sau sửa; không so sánh trực tiếp số test vì có thêm kịch bản.
- `Backend-Coverage-20261130-001336.txt`: coverage 91/87.67/94.21/90.76 (Statements/Branches/Functions/Lines) **V2.1**, không gắn nhãn V2.3.
- `Swagger-Live-20261130-003537-650.txt`, `OpenAPI-20261130-003537-650.json`: V2.2 21/21 kiểm tra live.
- `Orders-Rollback-20261130-001914.txt`, `Payments-CrossOrder-Idempotency-20261130-002159.txt`, RBAC, Staff, JWT logs: minh chứng lịch sử Phase 2.

Xem [minh chứng và cách chạy lại](verification/sandbox-v2.3/README.md), [kế hoạch kiểm thử](verification/sandbox-v2.3/integration-test-plan.md).
