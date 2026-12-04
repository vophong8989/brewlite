# Biên bản kiểm tra triển khai production — 04/12/2026

Mốc mã nguồn: `cfe33b6bdb8c3984ce4ed78be5cedf0f194efa82` (main, PR #20). Các kết quả dưới đây được đọc từ ảnh và văn bản do nhóm cung cấp, không phải một lượt kiểm thử mới. Thời gian theo GMT+7 trừ timestamp SQL UTC.

## Địa chỉ triển khai ghi nhận

- Web: [https://brewlite-iota.vercel.app](https://brewlite-iota.vercel.app)
- API: [https://brewlite-api-2ifr.onrender.com](https://brewlite-api-2ifr.onrender.com)
- Health: [https://brewlite-api-2ifr.onrender.com/health](https://brewlite-api-2ifr.onrender.com/health)

Các địa chỉ lấy từ ảnh triển khai; cần kiểm tra lại khi demo/nộp bài. Render là Docker service từ Git; GHCR là registry lưu image theo SHA, chưa có bằng chứng Render pull image từ GHCR.

## Minh chứng và phạm vi kết luận

Bộ gốc `BrewLite-Production-Evidence (1).zip` giữ ngoài repository. Không đưa ảnh dashboard nguyên bản, thông tin cá nhân hay thông tin kết nối vào Git công khai.

| Mã | File trong bộ minh chứng | Quan sát | Kết luận |
|---|---|---|---|
| PROD-01 | 01-GitHub-CI-CD/01-GitHub-CI.png | CI #28, main cfe33b6, Success, 3m45s | CI main thành công; chưa lưu log từng bước |
| PROD-02 | 01-GitHub-CI-CD/02-GitHub-CD.png | CD #1, gate và image xanh, deploy skipped, tag SHA | Gate + GHCR đạt; triển khai tự động chưa đạt |
| PROD-03 | 02-Render-Vercel/03-Render-Backend.png | Docker, main cfe33b6, Live, First Deploy | API đã triển khai; không phải bằng chứng CD deploy |
| PROD-04 | 02-Render-Vercel/04-PostgreSQL.png | PostgreSQL 16, Available, Singapore | DB hoạt động; chưa chứng minh private access |
| PROD-05 | 02-Render-Vercel/05-Vercel-Ready.png | Production Ready, preview báo lỗi tải menu | Build/deploy frontend đạt; cần ảnh menu hoạt động |
| PROD-06 | 03-Website-Customer/06-Customer-Order.png | Lịch sử có đơn đã thanh toán và đã hoàn thành, giá/topping | FR-08 có minh chứng production; không khẳng định mọi tài khoản/đơn |
| PROD-07 | 04-Website-Staff/07-Staff-Barista.png | Quầy pha chế có đơn đã thanh toán, nút Đang pha chế | FR-09 có minh chứng queue; chưa chứng minh đầy đủ RBAC/polling production |
| PROD-08 | 05-PostgreSQL/Production-Database-Test.txt | [Kết quả SQL tổng hợp](Production-Database-Test.txt) | 10 bảng, 3 migration có finished_at, 9 sản phẩm; tại lần cuối 3 COMPLETED, 3 SUCCESS |

Ảnh quầy pha chế do nhóm gửi riêng trước bộ ZIP còn ghi nhận trạng thái READY và thông báo cập nhật đơn. Lịch sử sau đó có thêm đơn; số lượng SQL là snapshot theo thời điểm, không phải số lượng hiện tại. Hai tổng 3 không chứng minh đối chiếu khóa ngoại từng giao dịch. Thanh toán mô phỏng, không có tiền thật.

## Việc cần bổ sung trước release

- [x] CD #3 chạy đủ deploy Render đúng SHA, deploy Vercel, smoke API/HTTPS/browser; [PROD-09/10](cd-production.md). Cần lưu thêm raw log và digest image.
- [ ] Chụp menu tải thành công, health 200; kiểm tra cold start và mobile.
- [x] Render dashboard xác nhận external traffic not allowed.
- [ ] Hậu kiểm health/menu sau khóa, negative test từ ngoài và credential rotation; không ghi secret vào minh chứng.
- [x] PR #22 đã merge [deployment diagram nguồn + SVG](../../diagrams/deployment-production.md); rollback chưa diễn tập.
- [x] p95, audit hotfix, clean clone và CD #6 tự động PASS; PWA local cài đặt thành công.
- [ ] Xác nhận PWA production, demo/release. Xem [Final 1](../final-20261204/README.md).

Nguồn local và CI lịch sử: [Evidence index](../../evidence-index.md). Không dùng kết quả local để thay cho nghiệm thu production.
