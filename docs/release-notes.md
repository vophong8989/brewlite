# Release notes — ứng viên v1.0.0

Trạng thái: ứng viên phát hành, chờ hai thành viên xác nhận và tạo tag/release. Mốc nghiệm thu kỹ thuật: `8d3ff1344cd2fc365979066ddcb8d3cd2c7407d3`, 04/12/2026. Mốc c343606 và f473c2f bên dưới là lịch sử. SHA phát hành cuối xác định khi chốt tag sau CI/CD.

## Thay đổi chính

- Sprint 1: menu Next.js mobile-first, loading/empty/error, API danh sách và chi tiết, PostgreSQL migration/seed.
- Sprint 2: size/topping, giỏ hàng client, đăng ký/đăng nhập JWT, tạo đơn với giá server và trừ kho trong transaction, thanh toán Ví/Thẻ mô phỏng có idempotency, lịch sử, polling và quầy pha chế phân quyền.
- API V2.7: bảo toàn logic giao dịch và hợp đồng V2.3; đơn giản hóa mã order/payment để dễ đọc. Có health check, validate và xử lý lỗi.
- Delivery: Compose local, CI full stack, Secret Scan, CD gate và image GHCR theo commit; Render và Vercel đã có bản triển khai.

- Hotfix bảo mật PR #23/#24: cross-spawn 7.1.2 cho API và web, chỉ thay đổi dependency.

## Kiểm thử và triển khai

| Mốc | Kết quả |
|---|---|
| Sprint 1 local | 51/51 |
| Backend Sprint 2 local | 301 regression + 17 PostgreSQL integration = 318/318 |
| Frontend R3 local | 21/21 Jest, 4 nhóm browser smoke PASS; Compose/HTTP smoke PASS |
| CI main | #28 Success ở cfe33b6 |
| CD | #1 deploy skipped (lịch sử); [#3](verification/production-20261204/cd-production.md) gate/image/deploy và smoke PASS, main 0b71498; CD #6 tự động PASS trên c343606 |
| Production | 10 bảng, 3 migration hoàn tất, 9 sản phẩm; snapshot cuối 3 đơn COMPLETED và 3 payment SUCCESS; lịch sử và staff queue có ảnh |

[Danh mục minh chứng](evidence-index.md) · [Chi tiết production](verification/production-20261204/README.md).

Clean clone main c343606, E2E PASS; 339 test local sau hotfix; p95 91,98 ms (trước hotfix), PWA local cài thành công. [Final 1](verification/final-20261204/README.md).

## Giới hạn đã biết

FR-02 lọc danh mục client, chưa lọc giá. FR-10/11 (Should) và FR-12/13 (Could) chưa triển khai; PENDING bỏ dở giữ tồn kho. Chưa có idempotency cho tạo đơn. Thanh toán chỉ mô phỏng. PWA local đã cài; chưa xác nhận nguồn production của ảnh app thứ hai. CD #6 tự động PASS; DB external blocked theo dashboard nhưng hậu kiểm và credential rotation chưa xác nhận. Rollback production chưa diễn tập. Render free có cold start; không cam kết uptime. Không suy ra mọi AC đạt từ số test.

## Nâng cấp, vận hành và rollback

[README](../README.md) cho local; [Deployment](deployment.md) cho cấu hình cloud và [Rollback](rollback-guide.md) cho sự cố. Chỉ chạy `prisma migrate deploy` trên production theo pipeline, không reset DB. Tắt seed sau bootstrap. Khi triển khai lỗi, dừng phát hành, xác minh SHA và tương thích schema trước rollback. Không xóa dữ liệu để khắc phục lỗi deploy.

## Điều kiện tạo tag

Review chéo PR, CI và Secret Scan PASS trên SHA cuối, deploy và smoke PASS, DB private/credential an toàn, URL còn hoạt động, sơ đồ đúng thực tế, demo và báo cáo được nhóm xác nhận. Sau đó mới tạo tag `v1.0.0` và ghi SHA/run URL thật vào release. Hiện chưa xác nhận các điều kiện này đầy đủ.

## Cập nhật ứng viên sau PR #27 (04/12)

Main `f473c2fad9c15b93f2b18c5274cfbb67a31454ee`: PR #26 chuẩn hóa seed credentials, 9 test mới, dọn file mẫu và Docker runtime; PR #27 đồng bộ UML/tài liệu. CI 348/348, Compose/HTTP và E2E PASS; CD gate/image/deploy/smoke PASS. Digest `sha256:88be3af89a724211347fdcddf91ce4f79fe3cefcf2440cff99a57dc1fce80917`. [Minh chứng bổ sung](verification/final-20261204-followup/README.md). Đây là ứng viên phát hành, chưa tạo tag; SHA của release phải là commit cuối sau PR bàn giao. Credential chưa xoay, rủi ro còn mở; nhóm cần xác nhận review/retro, demo, quyền GV và quyết định chấp nhận rủi ro trước release.

## Nghiệm thu kỹ thuật sau PR #28

CI #47 và Secret Scan #47 PASS; [CD #10](https://github.com/vophong8989/brewlite/actions/runs/47320009118) gate/image/deploy và smoke PASS trên `8d3ff13`. 310 API + 17 integration + 21 web = 348/348; Compose và 4 nhóm E2E PASS riêng. [Minh chứng](verification/final-20261204-release-candidate/README.md). Không cộng dồn test cũ. Credential rotation chưa thực hiện, nhóm cần xác nhận rủi ro, review/retro, demo và quyền GV. Chưa tạo tag/release; không đánh đồng SHA kiểm thử với SHA phát hành cuối.
