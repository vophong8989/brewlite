# ADR-007 — Phụ lục đối chiếu sandbox V2.3

Ngày 30/11/2026. Trạng thái: **đã kiểm chứng local; đề xuất nhóm duyệt trước tích hợp**. Không thay thế ADR-007 hiện có, không khẳng định main đã có backend.

## Bối cảnh và quyết định

- Orders ban đầu dùng Serializable, retry P2034 tối đa 3 lần. Hai kịch bản 10 request trước sửa: 6/20 tạo đơn, 14/20 HTTP 500; không có tồn kho âm trong lần thử. Log không ghi mã Prisma cụ thể của HTTP 500, nên nguyên nhân P2034 là giả thuyết phù hợp chứ chưa xác nhận trực tiếp.
- V2.3 dùng Read Committed. Gộp số lượng theo Product ID; `SELECT "id" FROM "Product" WHERE "id" IN (...) ORDER BY "id" FOR UPDATE` bằng Prisma.sql/Prisma.join trước đọc giá/tồn kho. Kiểm tra danh mục, snapshot và giá nguyên VND; UPDATE có điều kiện `available=true AND stock>=quantity` rồi tạo Order/OrderItem trong cùng transaction. Lỗi bất kỳ rollback; P2034 retry tối đa 3 lần thực thi, maxWait 10s, timeout 15s mỗi transaction. Không retry các lỗi bất kỳ. Không bảo đảm latency production hay mọi mức tải.
- Payments Read Committed: lock Order của chính user trước tra key. Hash từ input đã parse; unique `(userId,idempotencyKey)`; replay trước kiểm tra PENDING. SUCCESS cập nhật Order có điều kiện rồi ghi Payment; FAILED ghi Payment và commit 402, giữ PENDING. P2002 retry toàn transaction một lần. Không có cổng ngân hàng thật.
- Header key thực tế: `^[A-Za-z0-9._:-]{1,128}$`. Khi simulate bật, bỏ trường khác với explicit SUCCESS trong hash (null vs SUCCESS); frontend nên bỏ simulate mặc định hoặc giữ nguyên body khi replay. Khi tắt, parser bỏ qua simulate kể cả giá trị sai kiểu; hash sử dụng null và kết quả SUCCESS. Thay đổi ngữ nghĩa hash khi tích hợp phải được nhóm duyệt trước khi có dữ liệu idempotency dùng chung.
- STAFF/MANAGER dùng compare-and-set status, chỉ các bước liền kề. Queue PAID/PREPARING/READY cũ nhất trước; không hủy thủ công.
- Các ID là UUID logic, Prisma String/Postgres TEXT. Money Int VND. Schema có ProductTopping PK kép, ProductSize unique theo product/size, Payment unique theo user/key. Chưa có DB CHECK stock >=0, partial unique SUCCESS/order hoặc FK kép Payment-owner. Đề xuất xem xét với Phong khi làm migration chính thức.

## Hệ quả / điều kiện

Read Committed + row locks giảm xung đột ghi cùng Product, nhưng không khóa trực tiếp ProductSize/Topping. Nếu FR-13 được triển khai, quy tắc cập nhật danh mục cần đồng bộ lock với Order hoặc chọn cơ chế nhất quán khác. PENDING giữ kho; `expiresAt` chưa kích hoạt FR-10. Không reset migration đã áp dụng chung.

PrismaService hiện **eager connect** (`onModuleInit/$connect`); Dockerfile hiện migrate trước start. Khả năng startup lúc DB down chưa đạt bằng chứng; mục tiêu lazy connect của ADR cũ chưa hiện thực. INT-T12 chỉ chứng minh DB outage/recovery khi app đã init.

## Kiểm chứng

V2.3 ZIP SHA256 C22E5643F4A6BACFBB1D6C38DEA82307E004B905EFC8F734522CE85C5217BF93. 276/276 Jest regression và 16/16 Integration (26 suites tổng cộng), 40 request concurrency: 26 HTTP 201, 14 HTTP 409, không 500. INT-X02 rollback thực tế; INT-T09/X03 idempotency; INT-T11 staff; INT-T12 health. Xem `Integration-PostgreSQL-20261130-005000-753.txt` và log regression trong backup. CI, E2E, production chưa chứng minh.
