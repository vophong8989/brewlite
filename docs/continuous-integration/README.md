# Minh chứng CI — ISS-09

Ảnh do Phong cung cấp, đã merge PR #11 tại mốc 7ffacb7. Giữ nguyên ảnh gốc.

- [CI pass](pr-ci-pass.png): PR #7, CI và Secret Scan xanh; vẫn cần review theo thiết lập bảo vệ nhánh.
- [CI fail](pr-ci-fail.png): PR #10 thử nghiệm, CI đỏ (Required), Secret Scan xanh; review cũng chưa đạt. Không bypass/merge PR đỏ.

Hai ảnh minh chứng CI có thể báo pass/fail và PR chịu kiểm soát. Pipeline tại mốc này còn bỏ qua API khi chưa có package, vì vậy không chứng minh build/test toàn backend. Chờ run đầy đủ khi tích hợp và minh chứng CD/deployment riêng.

[PR #7](https://github.com/vophong8989/brewlite/pull/7) · [PR #10](https://github.com/vophong8989/brewlite/pull/10) · [PR #11](https://github.com/vophong8989/brewlite/pull/11)

## CI mở rộng sau PR #15 (03/12/2026)

[Workflow CI](../../.github/workflows/ci.yml) giữ nguyên job `ci` và tên workflow `CI`; [Secret Scan](../../.github/workflows/secret-scan.yml) không thay đổi. Workflow chạy khi push main, PR vào main và có thể được gọi qua `workflow_call`. Thiếu mã nguồn hoặc script bắt buộc làm CI thất bại thay vì bỏ qua.

| Bước | Mục tiêu kiểm chứng |
|---|---|
| Repo hygiene | Có cấu trúc, sơ đồ có SVG và tài liệu đạt quy ước |
| API | npm ci, Prisma generate, lint, 301 regression, build |
| Migration | PostgreSQL service `brewlite_ci`, migrate deploy, schema diff, seed menu |
| Integration | Runner `--local`, database `brewlite_integration` cổng 55433 riêng; 17 test kể cả INT-T12 dừng/khôi phục DB |
| Web | npm ci, lint, 21 Jest, Next.js build |
| Compose | Build API/web, DB riêng `brewlite_demo`, chờ readiness HTTP có giới hạn |
| E2E | Playwright 1.51.1 (bản tái lập R3), Chromium, bốn nhóm smoke đã chạy local |
| Cleanup | Dừng và xóa volume demo chỉ trên runner CI dùng một lần; dọn container integration có nhãn riêng |

Mỗi run tạo mật khẩu demo ngẫu nhiên và mask trên log, không sử dụng secret production; file môi trường nằm ngoài checkout. Không commit hoặc upload file môi trường. Playwright cài riêng vào thư mục tạm, không sửa dependency ứng dụng. Compose bật mô phỏng thanh toán chỉ cho demo CI, không dùng cấu hình này để triển khai production.

### Xác nhận trên GitHub Actions

1. Tạo PR từ nhánh CI mở rộng vào main; chờ `ci` và `Secret Scan` thành công.
2. Mở log job `ci`, xác nhận 301 regression, 17 integration (không skip INT-T12), 21 frontend test, `COMPOSE AND HTTP SMOKE PASS` và `E2E SMOKE PASS`.
3. Lưu đường dẫn run, SHA commit và ảnh/log đã loại thông tin nhạy cảm vào thư mục minh chứng của nhóm. Nếu lỗi, không merge; kiểm tra đúng bước đỏ.
4. Review chéo và chỉ merge khi required checks thành công. Kiểm tra run main sau merge.

Trạng thái tại thời điểm soạn: cấu hình CI mới chưa chạy trên GitHub Actions. Các số test là mục tiêu dựa trên [minh chứng V2.7](../verification/integrated-v2.7/README.md) và [R3 local](../verification/frontend-sprint2.md), không phải kết quả CI mới. CD, GHCR, production smoke và rollback cần PR riêng sau khi CI ổn định.

## Mốc PR #19 (03/12/2026)

Commit đầu `a52f25b` fail vì Playwright 1.51.1 không hỗ trợ Ubuntu 26.04. Commit sửa `469d57c` pin runner `ubuntu-24.04`, ảnh PR xác nhận xanh, review approve và merge `26d5718` với 2 checks PASS. [PR #19](https://github.com/vophong8989/brewlite/pull/19). Cần lưu log chi tiết của run và run push main để nghiệm thu, không dùng ảnh PR thay cho bằng chứng production. [CD candidate](../deployment.md) kiểm tra đúng SHA main đã qua CI và Secret Scan.
