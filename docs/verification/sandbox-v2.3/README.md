# Minh chứng backend sandbox V2.3

Mốc 30/11/2026, ZIP gốc `BrewLite-Backend-V2.3-Verified-20261130-005450.zip` (SHA256 `C22E5643F4A6BACFBB1D6C38DEA82307E004B905EFC8F734522CE85C5217BF93`). Mã nguồn API vẫn chưa merge main tại 7ffacb7; đây là kết quả local, không phải CI/production.

| Minh chứng | Kết quả |
|---|---|
| [Regression](Integration-Regression-20261130-005000-753.txt) | 276/276; 25 suites |
| [Integration PostgreSQL](Integration-PostgreSQL-20261130-005000-753.txt) | 16/16; 1 suite; 3 migration; health 200/503/200 |
| [Swagger live V2.2](Swagger-Live-20261130-003537-650.txt) | 21/21 kiểm tra cấu trúc/HTTP, không cộng vào 292 Jest |
| [Concurrency trước sửa](Orders-Concurrency-29-11.txt) | 1/12; 14 HTTP 500/20 |
| [Concurrency sau sửa](Orders-Concurrency-AFTER-FIX-29-11.txt) | 18/18; 0 HTTP 500/30, có thêm kịch bản |
| [OpenAPI](OpenAPI.json) | JSON xuất từ V2.2, nghiệp vụ không đổi V2.3 |

Log được chuyển mã về UTF-8 và bỏ ANSI để đọc trên GitHub; bản gốc giữ trong ZIP backup. Không công bố database dump, `.env`, mật khẩu hoặc token. Coverage 91/87.67/94.21/90.76 là V2.1, chưa đo V2.3. Tổng 292 test tự động qua hai lần chạy; không cộng lại các lần chạy lịch sử.

## Chạy lại (tại thư mục API sandbox, sau khi có dependencies)

```sh
npm ci
npm run prisma:generate
npm test -- --runInBand
npm run lint
npm run build
npm run test:integration
```

Local runner dùng Docker riêng `brewlite-integration-db`, bind loopback 55433, DB `brewlite_integration`; không reset `brewlite_test`. Chạy outage sẽ stop/start container integration. Không chạy đồng thời hai runner trên cùng DB. External CI mode dùng `BREWLITE_INTEGRATION_DATABASE_URL` trỏ PostgreSQL test riêng (`localhost:5432`, database brewlite_integration, schema public) và `node test/integration/run.cjs`; INT-T12 skip có chủ đích, kỳ vọng 15 pass + 1 skip. Cần xác minh thực tế CI sau tích hợp. Không dùng production DSN.

[Kế hoạch test](integration-test-plan.md) · [Traceability V2.3](../../traceability-v2.3.md) · [API V2.3](../../api-contract-v2.3.md).

## Chưa nghiệm thu

CI full pipeline, E2E Playwright, UI Sprint 2, production HTTPS, deployment/rollback và security hardening. Chưa xác minh phục hồi backup. FR-10/11/12/13 chưa triển khai; không công bố dữ liệu test như dữ liệu sản xuất.
