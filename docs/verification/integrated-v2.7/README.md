# Minh chứng Backend Sprint 2 V2.7 sau tích hợp

Ngày 01/12/2026, nhánh `feat/api-sprint2`, base main `c7d2076` (PR #16). Kết quả local Windows, Node 24.22.1, npm 11.19.1, Docker 29.9.2. CI dùng Node 22; kết quả CI của PR này chưa có.

| Kiểm tra | Kết quả |
|---|---|
| SHA256 trước test | 95/95 (94 file API và .gitkeep) |
| npm ci, Prisma Generate 5.22.0, ESLint, Nest build | PASS |
| Regression | 301/301, 27 suites, 30.059 s |
| Integration PostgreSQL | 17/17, 1 suite, 16.426 s |
| Migration | 3 migration, không còn migration chờ trên DB thử nghiệm đã có |
| Git diff --cached --check | PASS; 62 file backend staged, 58 thêm, 4 sửa |

Tổng 318/318 test, 28 suites; không cộng test lịch sử. Nguồn minh chứng gốc giữ ngoài Git: `Sprint2-Integrated-20261201-174146.txt` và `Sprint2-Integration-Final-20261201-174529.txt` (bản tải lên có hậu tố `(1)`). Bản đầu dừng trước integration vì wrapper PowerShell làm mất `--local`; lần sau gọi trực tiếp Node và đạt. Các log lỗi Health/HTTP trong regression là tình huống kiểm thử. Bảng này là bản tóm tắt, không phải log nguyên văn. Không đưa tên máy, đường dẫn cá nhân, mật khẩu hay token vào Git.

## Integration trên PostgreSQL thực

Nguồn test: [brewLite integration](../../../apps/api/test/integration/brewlite.integration.cjs).

| Test | Kết quả local |
|---|---|
| INT-X01 | Menu và detail PASS |
| INT-T01/02 | Đăng ký đồng thời, JWT expiry, role DB, tài khoản bị xóa PASS |
| INT-T03/04/05, INT-X02 | Giá server, snapshot, atomic stock, đồng thời và rollback PASS |
| INT-T06/07/08/09/10, INT-X03/04 | Thanh toán, replay, idempotency, ownership, history PASS |
| INT-T11 | Staff queue, RBAC, chuyển trạng thái liền kề và race PASS |
| INT-X05 | Rate limit, security headers PASS |
| INT-T12 | DB down/recovery, health 200/503/200; API mới khởi động khi DB down PASS |

INT-T05: đủ hàng 10/10 tạo đơn; giới hạn 4 tạo/6 xung đột; đảo thứ tự 10/10; gộp số lượng 2 tạo/8 xung đột. Cả bốn kịch bản stock=0.

## Chạy lại

Tại `apps/api`, Node 22 theo CI, Docker Desktop đang chạy:

```powershell
npm.cmd ci
npm.cmd run prisma:generate
npm.cmd run lint
node node_modules/jest/bin/jest.js --runInBand
npm.cmd run build
node test/integration/run.cjs --local
```

Runner local dùng container `brewlite-integration-db`, loopback 55433, DB `brewlite_integration`. Không dùng DB chính, không chạy đồng thời hai runner. Chế độ external yêu cầu `BREWLITE_INTEGRATION_DATABASE_URL` trỏ DB test riêng đúng tên, cổng 5432 hoặc 55433; INT-T12 skip có chủ đích khi không có container do runner quản lý (16 pass + 1 skip dự kiến, chưa xác minh CI).

## Giới hạn

Chưa chạy E2E, frontend Sprint 2, CI PR Sprint 2, CD, production, p95 hay coverage V2.7. Chưa chạy Docker build V2.7 sau tích hợp local; CI hiện có bước build image. Không suy ra toàn bộ SRS đã đạt từ số test. FR-02/10/11/12/13 chưa triển khai backend; FR-04 thuộc client. Đơn PENDING bỏ dở có thể giữ tồn kho. [Minh chứng lịch sử V2.3](../sandbox-v2.3/README.md).
