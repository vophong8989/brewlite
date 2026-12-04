# Đối chiếu Activity Diagram Task 2.1

**Sơ đồ:** `activity-end-to-end.puml`  
**Nguồn:** `srs.md`, `uc-01-checkout.md`, `sequence-checkout.puml`

| Phân đoạn / nhánh | UC-01 hoặc FR/US | AC từ SRS |
|---|---|---|
| Menu loading/empty/error | FR-01; US-01 | FR-01-AC1, FR-01-AC2, FR-01-AC3 |
| Chi tiết, size/topping | FR-03; US-03 | FR-03-AC1, FR-03-AC3 |
| Giỏ client, sửa số lượng, giỏ rỗng | FR-04; US-04 | FR-04-AC1, FR-04-AC2, FR-04-AC3, FR-04-AC4 |
| Đăng ký/đăng nhập khi thiếu JWT | EX-01; FR-05; US-05, US-06 | FR-05-AC1, FR-05-AC2, FR-05-AC3, FR-05-AC4 |
| Tạo đơn thành công | MAIN 1-6; US-07 | FR-06-AC1, FR-06-AC5 |
| Lỗi JWT/role | EX-01, EX-02 | FR-06-AC4, FR-07-AC5 |
| Validate, sản phẩm không tồn tại | EX-03, EX-04 | FR-06-AC3 |
| Hết hàng và rollback | EX-05 | FR-06-AC2 |
| WALLET/CARD, thanh toán SUCCESS | MAIN 7-12; ALT-01; US-08 | FR-07-AC1, FR-07-AC6 |
| FAILED, thử key mới hoặc dừng | ALT-02; EX-06 | FR-07-AC2 |
| Cùng key/body; key khác body | ALT-03; EX-08 | FR-07-AC3 |
| Thiếu key; đơn không còn PENDING | EX-07, EX-09 | FR-07-AC4 |
| Đơn không tồn tại hoặc của người khác | EX-10 | FR-07-AC4, FR-07-AC5 |
| Theo dõi 5 giây, READY/COMPLETED | FR-09; US-10 | FR-09-AC1, FR-09-AC2 |
| STAFF/MANAGER xử lý trạng thái | FR-09; US-11 | FR-09-AC3, FR-09-AC4 |

## Nhánh cố ý lược bỏ / thể hiện gián tiếp

- **ALT-04 / EX-11:** FR-11 khuyến mãi là Should; chỉ có ghi chú.
- **EX-12:** FR-10 lazy expiration là Should; chỉ có ghi chú.
- **EX-13:** Retry mạng được thể hiện ở mức giữ key/body; cold start và 503 xem sequence/SRS.
- **Chi tiết Payment idempotency:** Chỉ thể hiện quyết định trả kết quả cũ; giao dịch và request hash nằm ở sequence diagram.
- **FR-12/FR-13:** Chức năng Could, ngoài luồng nghiệp vụ Must.

## Cập nhật 30/11/2026 (đối chiếu V2.3)

- [Activity lifecycle](activity-end-to-end.puml) thể hiện thứ tự nghiệp vụ, không đồng bộ hai session. [Activity tracking](activity-order-tracking.puml) mô tả polling độc lập mỗi 5 giây, READY thông báo, dừng khi trạng thái cuối hoặc rời màn hình; không dừng tác vụ nhân viên.
- [State Order](state-order.puml) phân biệt chuyển trạng thái Must đã kiểm thử và CANCELLED (FR-10) chưa triển khai.
- Read Committed, khóa Product trước đọc và kiểm tra tồn kho. Thanh toán khóa Order đúng chủ, replay trước kiểm tra PENDING. Xem [ADR-007 bổ sung](../architecture/adr/007-sandbox-v2.3-addendum.md).
- INT-T03/04/05/06/07/09/11, INT-X02/03/04 đã đạt sandbox; Đây là mốc sandbox lịch sử; UI Sprint 2 đã hiện thực, xem [E2E local](../verification/frontend-sprint2.md). Giữ các liên kết FR/UC/AC ở bảng trên.
