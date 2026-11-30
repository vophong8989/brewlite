# Task 5.2 - Kế hoạch và đối chiếu integration test

Phần dưới đây lưu kế hoạch gốc để bảo toàn mã truy vết. Quy tắc tên DB `_test`, reset fixture và trạng thái chưa viết test là lịch sử; runner V2.3 dùng `brewlite_integration`, không reset database dùng chung. Kết quả thực tế ở phần đối chiếu cuối tài liệu.

Chưa có schema chính thức và module Orders/Payments/Staff hoàn chỉnh nên chưa tạo file test chạy thực tế. Đây là danh sách test dự kiến, không phải log. Xác nhận mã INT-Txx còn trống trên main trước khi dùng. Chỉ chạy trên PostgreSQL local riêng hoặc service CI, database tên kết thúc `_test`; từ chối host/DB production, không dùng migrate reset trên database chung. Dùng migration đã commit, dữ liệu fixture biệt lập, reset dữ liệu của test có kiểm soát. Dùng JWT thật và HTTP thật khi test endpoint; không mock Prisma trong integration.

| Mã dự kiến | FR/NFR | Ca kiểm thử | Kết quả mong đợi |
|---|---|---|---|
| INT-T01 | FR-05-AC1/2 | Hai register đồng thời email cùng giá trị chuẩn hóa | Một 201, một 409; chỉ một user CUSTOMER, hash không phải plaintext |
| INT-T02 | FR-05-AC3/4, NFR-02 | Login seed/customer, JWT sai/hết hạn, user đổi role hoặc bị xóa, email ký tự `_`/`%` | Login đúng 200, sai 401, role không hợp lệ 403; không khớp nhầm email; token không lộ secret |
| INT-T03 | FR-06-AC1/5 | Order có size/topping/quantity hợp lệ | 201 PENDING, subtotal/discount/total đúng VND, snapshot đúng, stock giảm đúng |
| INT-T04 | FR-06-AC2 | Đơn nhiều dòng, một sản phẩm hết hàng | 409, không Order/OrderItem mới, mọi stock giữ nguyên |
| INT-T05 | FR-06-AC2 | Hai order tranh stock, nhiều dòng cùng Product | Không stock âm, chỉ yêu cầu đủ hàng thành công, rollback trọn vẹn |
| INT-T06 | FR-07-AC1 | Payment SUCCESS | 200, một Payment SUCCESS, Order PAID, không trừ kho lần hai |
| INT-T07 | FR-07-AC2/3 | FAILED, replay key cũ, thử key mới SUCCESS | 402 replay đúng body, stock không hoàn, key mới 200; đúng số bản ghi |
| INT-T08 | FR-07-AC3 | Cùng user/key khác body; hai user cùng key | Conflict 422 cho user cũ; user khác độc lập, không lộ kết quả người kia |
| INT-T09 | FR-07-AC1/3/4 | Hai request đồng thời cùng key và khác key trên một Order | Cùng key replay hoặc kết quả thống nhất; khác key không tạo hai SUCCESS, 409 khi không còn PENDING |
| INT-T10 | FR-07-AC4/5, FR-08-AC2/3 | Thiếu key, truy cập đơn người khác, danh sách lịch sử | 400 thiếu key; 404 đơn khác chủ; danh sách đúng user, mới nhất trước |
| INT-T11 | FR-09-AC3/4 | STAFF/MANAGER cập nhật từng trạng thái; CUSTOMER và chuyển sai | 200 đúng liền kề; 403 sai role; 409 nhảy bước, quay lại, CANCELLED thủ công |
| INT-T12 | NFR-03-AC1 | DB up/down/recovery khi API đang chạy | Health 200/503/200 theo hợp đồng, không lộ DSN |
| INT-T13 | FR-10 (Should) | Chỉ nếu triển khai: hết hạn PENDING và thanh toán đồng thời | CANCELLED chỉ từ PENDING; hoàn đúng một lần, PAID không hủy |

## Điều kiện CI và bàn giao

- Phong chuẩn bị service PostgreSQL riêng trong CI, chạy migration deploy trước integration. Kiểm tra URL chỉ trỏ DB test; không in secret. Có timeout và cleanup kết nối/app sau test.
- Viết test cùng PR module hoặc PR integration riêng theo nhóm chức năng. Liên kết test thật vào ma trận, chỉ ghi đạt khi có Actions run/log.
- Chạy cả Jest unit/HTTP và integration, phối hợp Phong với Playwright E2E, không thay E2E bằng mock. Cần thực hiện kiểm thử race bằng request đồng thời và kiểm tra trạng thái DB cuối cùng, không chỉ HTTP code.

## Tài liệu cuối kỳ cần hoàn thiện khi có minh chứng

README: prerequisite Node 22, Docker, cấu hình env tại root theo repo thật, lệnh cài từ lockfile, migrate/seed local an toàn, chạy API/web, lint/test/build, PWA, deploy và rollback theo pipeline Phong. Giữ cấu hình mẫu tại chỗ; không in secret; không reset DB production. Ghi FR-10–13 không triển khai nếu còn ngoài MVP và rủi ro stock giữ ở đơn PENDING.

Release notes: tag/commit thực, chức năng thực chạy, thay đổi thiết kế, giới hạn đã chấp nhận, URL production và kết quả smoke test, migration/rollback. Không đặt v1.0.0 trước nghiệm thu.

Sprint Review/Retrospective: goal, backlog/PR đã merge, demo và bằng chứng test thật, phần chưa hoàn thành, vấn đề phối hợp và cách cải thiện, phân công thực tế (nhất là Sequence/Class). Không bịa ngày merge hay kết quả.

Assignment conformance (làm chung): Task 1..5 -> link file, PR, tag, test/CI/deploy evidence, trạng thái đạt/chưa đạt. Rà lại từng AC Must, link tương đối, mỗi PUML có SVG, không còn nội dung chưa hoàn thiện, không đánh dấu TBD là đạt. Cả hai clone sạch và chạy theo README.


## Đối chiếu thực thi V2.3 — 30/11/2026

Giữ nguyên INT-T01..12. 16/16 local (12 chính thức + 4 mở rộng).

| Mã | Thực thi |
|---|---|
| INT-T01 | Đăng ký trùng đồng thời, chuẩn hóa email |
| INT-T02 | JWT expiry, role DB, user bị xóa, email chính xác |
| INT-T03 | Giá server, size/topping, snapshot, tồn kho |
| INT-T04 | Đơn nhiều món thiếu hàng, atomic |
| INT-T05 | 40 request: đủ, thiếu, đảo thứ tự, gộp quantity |
| INT-T06 | SUCCESS ghi đúng một lần, không trừ kho lần hai |
| INT-T07 | FAILED lưu, replay, key mới SUCCESS |
| INT-T08 | Key độc lập theo user |
| INT-T09 | Cạnh tranh cùng đơn, key giống/khác |
| INT-T10 | Key bắt buộc, ownership, lịch sử |
| INT-T11 | Queue, RBAC, adjacent transitions, race |
| INT-T12 | DB outage/recovery 200/503/200 |
| INT-X01 | Menu seed, detail |
| INT-X02 | Rollback thật sau khi trừ kho |
| INT-X03 | Cùng user/key khác đơn |
| INT-X04 | Tắt simulate |

INT-T13 vẫn là Should chưa chạy (FR-10 chưa triển khai). Local: `npm run test:integration`; external CI: `node test/integration/run.cjs` với BREWLITE_INTEGRATION_DATABASE_URL riêng; INT-T12 skip có chủ đích ở external mode. Xem README cùng thư mục.
