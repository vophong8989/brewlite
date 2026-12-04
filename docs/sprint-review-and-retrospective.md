# Sprint Review và Sprint Retrospective — BrewLite

Tổng hợp tiến độ đến 04/12/2026 từ tài liệu, mã nguồn và kết quả nhóm cung cấp. Đây là bản dự thảo để hai thành viên duyệt, không phải biên bản một cuộc họp đã diễn ra; không ghi nhận ý kiến cá nhân chưa được xác nhận.

## Sprint 1 — Review

**Mục tiêu:** MVP xem menu và chi tiết API, nền tảng repository/CI. Tài: tài liệu yêu cầu, thiết kế và frontend menu; Phong: repository, CI và backend Sprint 1 theo kế hoạch v3.

**Tạo phẩm:** API GET /products, GET /products/:id, migration init, seed menu; UI loading/empty/error, test menu. PR #16 đã merge; 51/51 test backend local và API smoke, Docker build đạt. CI có minh chứng PR xanh/đỏ lịch sử. Không đồng nhất test local với kiểm thử CI.

**Demo đề xuất:** chạy Compose, mở menu, thao tác danh mục, kiểm tra thông tin món và lỗi API trong môi trường test. [Minh chứng](evidence-index.md).

## Sprint 2 — Review

**Mục tiêu:** luồng từ menu đến nhận món, tích hợp/kiểm thử và triển khai production. Tài: backend V2.7, integration và tài liệu; Phong: frontend R3, Compose, E2E, CI/CD và triển khai. Cả nhóm review chéo và truy vết.

| Kết quả | Trạng thái |
|---|---|
| Backend và frontend luồng MVP | Có trên main; PR #17/#18 |
| Local test | 318 backend + 21 web; E2E R3 4 nhóm PASS |
| CI full stack | PR #19 và CI #28 thành công |
| Production bootstrap | Render Live, Vercel Ready, PostgreSQL Available; SQL/ảnh nghiệp vụ đã lưu |
| CD production | CD #3 thủ công PASS; CD #6 tự động PASS trên c343606 |
| Backlog mở rộng | FR-02 một phần, FR-10..13 chưa hoàn thành |
| Bàn giao | Deployment diagram merge #22; hotfix #23/#24; clean clone và E2E PASS; còn hậu kiểm DB, release/tag, demo và hồ sơ cuối |

**Demo đề xuất:** menu → size/topping → giỏ → đăng nhập → đặt đơn → thanh toán mô phỏng → nhân viên PAID/PREPARING/READY/COMPLETED → khách xem lịch sử. Kiểm thử lỗi, replay và RBAC trên local riêng. Không dùng production để chạy test phá dữ liệu.

## Retrospective — nhận xét dựa trên công việc đã ghi nhận

| Điều phát huy | Vấn đề quan sát | Hành động cải thiện / người phụ trách đề xuất |
|---|---|---|
| Giữ migration/seed Sprint 1 khi tích hợp V2.7; test regression và integration riêng | Wrapper PowerShell làm mất tham số `--local` | Tài: ghi lệnh Node trực tiếp trong README, lưu exit code |
| Test DB riêng và concurrency | Rủi ro stock bị giữ ở PENDING bỏ dở | Tài + Phong: ghi rõ giới hạn; quyết định FR-10 sau khi chốt Must |
| E2E R3 sửa selector mà không sửa nghiệp vụ | Locator trùng label và timeout; runner Ubuntu không tương thích Playwright | Phong: pin runner/Playwright, giữ locator ổn định, lưu log đỏ/xanh |
| CI gate kiểm tra SHA, Secret Scan, registry | Deploy skipped do cấu hình chưa bật | Phong: đã chạy CD #3 và CD #6 tự động PASS; lưu raw log |
| Có ảnh và SQL production | Minh chứng ban đầu chưa được lưu; credential DB đã lộ và external access mở khi kiểm tra | Cả nhóm: lưu evidence theo mốc, DB external đã chặn; hậu kiểm và credential rotation còn mở; không gửi secret |

Sự cố ổ C đầy khiến Docker gián đoạn; dọn dung lượng và chạy lại PASS, không sửa code. Bổ sung kiểm tra dung lượng trước build. [Final 1](verification/final-20261204/README.md).

## Kết thúc sprint và chốt nhóm

- Xác nhận phần Must qua [ma trận truy vết](traceability-matrix.md), không đánh dấu phần chưa triển khai là đạt.
- Tài rà soát báo cáo và minh chứng; Phong review sơ đồ triển khai, bổ sung raw log CD và access control; cả hai nghiệm thu và demo.
- Nhóm cần xác nhận nội dung review/retro, quyết định phạm vi Should/Could và thời điểm release. Chưa có bằng chứng cuộc họp chính thức hoặc phản hồi giảng viên tại mốc này.

## Bổ sung kết quả cuối ngày 04/12

PR #26 và #27 đã merge; CI 348/348, Compose/HTTP và E2E PASS; CD trên f473c2f PASS. Board tổng hợp tiến độ đã tạo, branch protection và Vercel Ignored Build Step có ảnh; kết nối PostgreSQL ngoài bị đóng. [Minh chứng](verification/final-20261204-followup/README.md). Hành động còn mở: rotation credential (chưa thực hiện), demo, quyền GV và tag/release. Bản tổng hợp chờ cả hai thành viên xác nhận, không ghi là biên bản đã duyệt.

## Cập nhật nghiệm thu sau PR #28

CI #47: 348/348, Compose/HTTP và 4 nhóm E2E PASS; CD #10 gate/image/deploy/smoke PASS trên `8d3ff13`. [Minh chứng](verification/final-20261204-release-candidate/README.md). Negative connection và cấu hình DB private đã có ở mốc trước. Credential rotation vẫn mở; không ghi nhận đã đổi. Nội dung Review/Retro này chờ hai thành viên xác nhận; không tự ghi biên bản hoặc ngày họp. Demo, quyền GV và release vẫn chờ xác nhận.
