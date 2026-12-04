# Nghiệm thu kỹ thuật Final 1 — 04/12/2026

Mốc mã nguồn kiểm thử sạch: `c34360636d20992be88b7303ffc990685089604d` (main, PR #24). Tài liệu tổng hợp từ log và ảnh người thực hiện cung cấp; không phải lần chạy mới. Các ảnh được cắt để tránh thông tin cá nhân/credential. Raw log gốc giữ riêng; không nhập bí mật vào repository.

| Hạng mục | Kết quả và giới hạn | Minh chứng |
|---|---|---|
| 1A Hiệu năng | 20 GET /products HTTP 200; p95 nearest-rank 91,98 ms < 500 ms; trung bình 82,85 ms; min 74,67, max 99,85. Render production, Windows PowerShell, 12:21:48 GMT+7, warm-up loại cold start. Trước PR #23/#24; không phải load test đồng thời. | [CSV](Performance-Results.csv), [Summary](Performance-Summary.txt) |
| 1B API security | PR [#23](https://github.com/vophong8989/brewlite/pull/23), main 143efaa; cross-spawn 7.0.6 → 7.1.2; 13 → 12 cảnh báo all (1 low, 11 moderate, 0 high/critical); production 6 moderate. Generate, lint, 301 regression (27 suites), 17 PostgreSQL integration, build và Docker build PASS. | Log PowerShell tổng hợp; [audit](../../security-audit.md) |
| 1C Web security | PR [#24](https://github.com/vophong8989/brewlite/pull/24), source 6b51289; cross-spawn 7.0.6 → 7.1.2; 19 → 18 moderate; production 0; lint, 21 Jest (2 suites), TypeScript, Next build PASS. Compose và E2E PASS. | Log PowerShell tổng hợp; [audit](../../security-audit.md) |
| 1D Clean clone | Clone main c343606, working tree sạch; Docker Engine 29.9.2, Compose 5.6.1, Node 22 Alpine image. Build tận dụng cache (không phải no-cache), tạo volume demo mới, DB không publish host port, API 33201 health ok/up, web 33200 HTTP 200; 4 nhóm E2E PASS. | [Trích log](Clean-Clone-Excerpt.txt) |
| 1E Mobile/PWA | Menu ở viewport 375 × 812, E2E kiểm tra không cuộn ngang ở giỏ hàng; manifest start_url /menu, display standalone; Chrome cài và mở app local. Cảnh báo thiếu screenshots cho rich install UI không chặn cài. Chưa xác nhận nguồn production của ảnh app thứ hai hoặc thiết bị điện thoại thật; không có kiểm thử offline. | [Mobile](Mobile-menu.png), [Manifest](Manifest.png), [App local](PWA-local.png) |
| 1F CD | [CD #6](https://github.com/vophong8989/brewlite/actions/runs/47278525253), trigger workflow_run, đúng SHA main c343606, Success 3m28s; gate 4s, image 59s, deploy 2m16s. Deploy summary xác nhận production SHA. CI #37 kích hoạt push; Secret Scan #37 Success 9s. Chưa lưu raw CD log/digest cho lần này. | [CD summary](CD-6.png) |
| 1G DB private | Ảnh Render dashboard nhận lúc 13:32 GMT+7 hiển thị External traffic not allowed tại External Database URL và PSQL Command. Cấu hình chặn external đã có bằng chứng; chưa có negative connection test và health/menu riêng sau khi khóa. Credential từng xuất hiện trong transcript; nhóm chưa đổi, khuyến nghị rotation. | [Ảnh đã cắt](DB-external-blocked.png) |
| 1H Hồ sơ | Tổng hợp này là bản dự thảo để nhóm review, bổ sung minh chứng và phát hành; chưa xác nhận tag, demo hoặc quyền giảng viên. | [Checklist](../../assignment-conformance.md) |

## Lưu ý về số lượng test

301 + 17 + 21 = 339 test local, 4 nhóm browser smoke riêng (không cộng số lần chạy lặp). Sprint 1 có 51 test lịch sử, không cộng vào tổng hiện tại. Không khẳng định 339 test production. CD #6 là smoke chỉ đọc theo workflow; không thay kiểm thử nghiệp vụ hoặc penetration test. Sự cố ổ C hết dung lượng gây Docker gián đoạn đã được xử lý, lần chạy lại thành công không sửa code.

## Việc còn mở

- Kiểm tra health/menu sau khi chặn external DB; xác nhận từ máy ngoài không truy cập PostgreSQL trực tiếp được, không mở lại allowlist và không ghi DSN vào log.
- Đổi/thu hồi credential từng xuất hiện trong transcript là khuyến nghị an toàn; chưa thực hiện theo quyết định hiện tại. Kiểm tra quyền và cấu hình production, không công bố secret.
- Xác nhận app cài từ production (URL hoặc thông tin ứng dụng), ưu tiên kiểm tra điện thoại thật nếu có; lưu log CD, digest và CI, xác minh backlog/branch protection/quyền giảng viên.
- Chốt review/retro, demo, báo cáo chung và tag/release. Rollback có hướng dẫn nhưng chưa diễn tập production; không tạo bằng chứng giả.
