# BrewLite — API Contract đối chiếu thực tế V2.7

Bản đối chiếu 01/12/2026 cho PR Sprint 2, bổ sung [API Contract thiết kế](api-contract.md). Nguồn: mã V2.7 tích hợp và test local 318/318. OpenAPI version 1.1; mặc định API 3001, web 3000, không prefix `/api`. Chưa xác nhận production URL. Bản V2.3 được giữ làm lịch sử.

## Quy ước

JWT HS256 Bearer; role hiện tại đọc DB theo sub, không tin role cũ trong token. UUID chuỗi, Orders/Payments/Staff chuẩn hóa lowercase; Products pipe kiểm tra regex và chuẩn hóa lowercase. VND integer 0..2147483647; thời gian ISO UTC. Request parser strict, không chấp nhận trường lạ; body không tin userId/giá từ client. Error thông thường `{statusCode,error,message,code?}`; code có thể vắng. Health có body riêng. OpenAPI được tạo ngoài production tại `/api-docs` và `/api-docs-json`; tắt ở production.

## Endpoint đang có

| Method / path | Quyền | Thành công | Mã lỗi đã mô tả trong OpenAPI |
|---|---|---|---|
| `GET /products` | Public | 200 | 500 |
| `GET /products/{id}` | Public | 200 | 400, 404, 500 |
| `GET /health` | Public | 200 | 500, 503 |
| `POST /auth/register` | Public | 201 | 400, 409, 429, 500 |
| `POST /auth/login` | Public | 200 | 400, 401, 429, 500 |
| `POST /orders` | CUSTOMER | 201 | 400, 401, 403, 404, 409, 500 |
| `GET /orders` | CUSTOMER | 200 | 401, 403, 500 |
| `GET /orders/{id}` | CUSTOMER/chủ đơn | 200 | 400, 401, 403, 404, 500 |
| `POST /payments` | CUSTOMER/chủ đơn | 200 | 400, 401, 402, 403, 404, 409, 422, 500 |
| `GET /staff/orders` | STAFF/MANAGER | 200 | 401, 403, 500 |
| `PATCH /staff/orders/{id}/status` | STAFF/MANAGER | 200 | 400, 401, 403, 404, 409, 500 |

## Chi tiết payload và hành vi

- Health: 200 `{"status":"ok","db":"up"}`; 503 `{"status":"error","db":"down"}`, no-cache. Không trả DSN.
- Menu: mảng top-level, `id,name,description,basePrice,imageUrl,category,available`; `available = available DB && stock>0`; không trả stock; sắp xếp createdAt asc/id asc. Không có lọc category/price trong API hiện tại. Detail thêm `sizes:[{code,extraPrice}]` theo S/M/L và `toppings:[{id,name,price}]` chỉ topping available, sắp giá/tên. Sản phẩm không tồn tại 404 PRODUCT_NOT_FOUND; UUID sai 400 VALIDATION_ERROR.
- Register: `{name,email,password}`; name trim 1–50 ký tự; email trim/lowercase tối đa 254, đúng định dạng; password >=8 ký tự, chữ và số, tối đa 72 byte UTF-8, không trim. Trả `{id,email,name,role}`; CUSTOMER duy nhất khi đăng ký công khai. Login: `{email,password}`; 200 `{accessToken,user}`. Body sai cấu trúc 400, credential sai 401 INVALID_CREDENTIALS. Email trùng 409 EMAIL_TAKEN.
- Orders: `{items:[{productId,size,quantity,toppingIds?,note?}]}`; 1–100 dòng; quantity nguyên 1–20 mỗi dòng; size S/M/L; tối đa 20 topping UUID khác nhau mỗi dòng, note tùy chọn 0–200 ký tự. Topping phải thuộc sản phẩm và available; size phải hỗ trợ. Không nhận note toàn đơn, promotionCode hoặc giá. Tính lại đơn giá = basePrice + extraPrice + tổng topping, lineTotal = unitPrice * quantity. Gộp lượng theo product; lock, trừ kho có điều kiện, tạo PENDING trong một transaction. `discountAmount=0`, expiresAt +30 phút, chưa có FR-10.
- Order response: `{id,status,subtotal,discountAmount,totalAmount,createdAt,expiresAt,items}`; mỗi item `{id,productId,productName,size,quantity,note,unitPrice,lineTotal,toppings:[{toppingId,toppingName,price}]}`. Detail thêm `payments:[{id,method,status,amount,failureReason,createdAt}]`. Order history chỉ chủ đơn; newest createdAt/id desc. Detail không tồn tại/ngoài quyền cùng 404 không code riêng. Không trả userId/passwordHash/key/hash/responseBody.
- Payments: `{orderId,method,simulate?}`; method WALLET/CARD, header `Idempotency-Key` bắt buộc, `[A-Za-z0-9._:-]{1,128}`. Thiếu/sai key 400 VALIDATION_ERROR. `simulate=SUCCESS|FAILED` nếu bật; khi tắt bỏ qua trường (kể cả kiểu không hợp lệ) và mặc định SUCCESS. Khi bật, omit và explicit SUCCESS có hash khác; khi tắt đều dùng null trong hash. Frontend giữ nguyên key và body khi mất phản hồi; key mới khi thử lại sau 402. Không tự retry tạo đơn. 200 `{paymentId,orderId,status:"SUCCESS",orderStatus:"PAID"}`; 402 PAYMENT_DECLINED lưu payment FAILED và giữ PENDING; replay trả đúng status/body đã lưu, kể cả 402; khác hash 422 IDEMPOTENCY_KEY_REUSED; key mới trên đơn không PENDING 409 ORDER_NOT_PAYABLE; 404 ngoài quyền không code riêng.
- Staff: queue array PAID/PREPARING/READY, createdAt asc/id asc, cùng shape Order không payments. PATCH `{status}` chỉ nhận chuỗi PREPARING/READY/COMPLETED; kiểu/trường sai 400, đích khác hoặc chuyển sai bước 409 INVALID_STATUS_TRANSITION, 404 không tồn tại. 401/403 theo guard. Không hỗ trợ CANCELLED thủ công.
- 500 lỗi không mong đợi: `{statusCode:500,error:"Internal Server Error",message:"Lỗi hệ thống nội bộ"}` không code. Không lộ stack/DSN. 401 JWT UNAUTHORIZED, 403 FORBIDDEN.

## Bổ sung bảo mật V2.7

- POST login tối đa 10 request/phút, register 5 request/phút, theo socket IP và process, không tin X-Forwarded-For. 429 `RATE_LIMITED`, header `Retry-After` (giây). Khi đi qua reverse proxy nhiều khách có thể chung bucket; chưa nghiệm thu production.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`; auth/orders/payments/staff orders có `Cache-Control: no-store`.
- Production từ chối JWT secret yếu/mẫu, CORS không cụ thể và PAYMENT_ALLOW_SIMULATE=true. Tắt lựa chọn simulate không biến mock payment thành thanh toán thật.

## Giới hạn của snapshot V2.7 và cập nhật 04/12/2026

FR-02, FR-10/11/12/13 chưa triển khai tại backend V2.7; FR-04 và polling/màn hình thanh toán đã hiện thực frontend Sprint 2; xem [minh chứng E2E](verification/frontend-sprint2.md). Chưa thay đổi ORDER_NOT_FOUND hoặc quy tắc hash; cần review chung nếu muốn điều chỉnh. OpenAPI schema mô tả enum simulate hợp lệ; runtime ignore mọi giá trị khi tắt, đây là khác biệt cần ghi chú chứ không sửa nghiệp vụ ở Phase 5. Snapshot V2.7 không tự chứng minh production/CI; xem [Final 1](verification/final-20261204/README.md) cho mốc mới hơn.

[OpenAPI source V2.7](../apps/api/src/openapi/brewlite-openapi.ts) · [Minh chứng tích hợp](verification/integrated-v2.7/README.md). JSON V2.3 là lịch sử, không phải OpenAPI export V2.7.
