# Ma trận truy vết yêu cầu — BrewLite

## 1. Hướng dẫn đọc bảng và quy ước cập nhật

- **Mục đích:** Đảm bảo mọi yêu cầu chức năng (`FR-01..FR-13`) và phi chức năng (`NFR-01..NFR-06`) đều truy vết được xuyên suốt từ User Story/Use-case → Thiết kế/Sơ đồ/Kiến trúc → Mã nguồn/API → Kiểm thử.
- **Quy ước mã định danh:**
  - Yêu cầu: `FR-xx` (Functional Requirement), `NFR-xx` (Non-Functional Requirement).
  - Nhu cầu người dùng & ca sử dụng: `US-xx` (User Story), `UC-xx` (Use-case).
  - Sơ đồ & kiến trúc: `UCD-01` (Use-case tổng quát), `UCD-02` (Use-case checkout), `Activity-01`, `Sequence-01`, `Class-01`, `Deploy-01`, `ARCH-WEB`, `ARCH-API`, `ARCH-DB`, `ARCH-CI`.
  - Kiểm thử: `UI-Txx` (Component/UI test), `API-Txx` (Unit/API test), `INT-Txx` (Integration test), `E2E-Txx` (End-to-end test).
- **Tài liệu nguồn:** [SRS](requirements/srs.md), [User Stories](requirements/user-stories.md), [Context & Scope](requirements/context-and-scope.md), [API Contract (thiết kế)](api-contract.md).
- **Quy tắc chuyển từ `TBD` sang liên kết (link):**
  - Chỉ chuyển tên tạo phẩm thành liên kết Markdown tương đối (ví dụ `[Class-01](diagrams/class-domain.puml)`) **khi tệp thực tế đã được tạo và đưa vào cùng PR hoặc đã tồn tại trên nhánh `main`**.
  - Liên kết tới tài liệu thiết kế chỉ chứng minh có tạo phẩm; không chứng minh chức năng đã triển khai hoặc kiểm thử đạt.
  - Các tạo phẩm chưa tồn tại trên `main` phải ghi rõ `(TBD)` và giữ nguyên đủ 5 cột, không tự ý xóa cột hay khẳng định tiêu chí chấp nhận đã đạt trước khi chạy kiểm thử.

---

## 2. Bảng ma trận truy vết tổng hợp

Mốc main 7ffacb7: API vẫn chưa merge. [Ma trận đối chiếu V2.3](traceability-v2.3.md) bổ sung đường dẫn code sandbox, test và phần còn thiếu; không biến TBD trên main thành PASS.

| Mã yêu cầu | Use-case / User Story | Thiết kế / Sơ đồ | Code / API | Test |
|---|---|---|---|---|
| FR-01 | US-01, US-17; UC-03 | [Activity-01](diagrams/activity-end-to-end.puml), [Class-01](diagrams/class-domain.puml), [UCD-01](diagrams/usecase-overview.puml) | `GET /products` (API trên main: TBD); [Menu](../apps/web/src/app/menu/page.tsx), [MenuList](../apps/web/src/components/MenuList.tsx), [ProductCard](../apps/web/src/components/ProductCard.tsx), [products](../apps/web/src/lib/products.ts) | [UI-T01..T12](../apps/web/src/__tests__/menu.test.tsx) (phạm vi Menu; API-T01, API-T07 và tích hợp trên main: TBD); local sandbox: INT-X01 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-02 | US-02, US-16; UC-04, UC-05 | [UCD-01](diagrams/usecase-overview.puml), [Class-01](diagrams/class-domain.puml) (`Product.category`) | `GET /products?category=...` (Should); lọc giá (Could); code: TBD | TBD |
| FR-03 | US-03; UC-06 | [Activity-01](diagrams/activity-end-to-end.puml), [Class-01](diagrams/class-domain.puml) | `GET /products/:id`; code: TBD | Trên main: TBD; local sandbox: INT-X01, INT-T03 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-04 | US-04; UC-07 | [Activity-01](diagrams/activity-end-to-end.puml), [Class-01](diagrams/class-domain.puml) (không có Cart server) | Giỏ hàng client; code: TBD | TBD |
| FR-05 | US-05, US-06; UC-08, UC-09; UC-01 (tiền điều kiện đăng nhập) | [Activity-01](diagrams/activity-end-to-end.puml), [Sequence-01](diagrams/sequence-checkout.puml), [Class-01](diagrams/class-domain.puml), [ADR-003](architecture/adr/003-jwt.md) | `POST /auth/register`; `POST /auth/login`; code: TBD | Trên main: TBD; local sandbox: INT-T01/02 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-06 | US-07; UC-01 | [UC-01 đặc tả](requirements/uc-01-checkout.md), [UCD-02](diagrams/usecase-checkout.puml), [Activity-01](diagrams/activity-end-to-end.puml), [Sequence-01](diagrams/sequence-checkout.puml), [Class-01](diagrams/class-domain.puml), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất) | `POST /orders`; code: TBD | Trên main: TBD; local sandbox: INT-T03/04/05, INT-X02 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-07 | US-08; UC-01, UC-02, UC-17, UC-18 | [UC-01 đặc tả](requirements/uc-01-checkout.md), [UCD-02](diagrams/usecase-checkout.puml), [Activity-01](diagrams/activity-end-to-end.puml), [Sequence-01](diagrams/sequence-checkout.puml), [Class-01](diagrams/class-domain.puml), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất) | `POST /payments`; code: TBD | Trên main: TBD; local sandbox: INT-T06/07/08/09/10, INT-X03/04 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-08 | US-09; UC-10 | [Activity-01](diagrams/activity-end-to-end.puml), [Sequence-01](diagrams/sequence-checkout.puml), [Class-01](diagrams/class-domain.puml) | `GET /orders`; `GET /orders/:id`; code: TBD | Trên main: TBD; local sandbox: INT-T03/06/10 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-09 | US-10, US-11; UC-11, UC-12 | [Activity-01](diagrams/activity-end-to-end.puml), [Class-01](diagrams/class-domain.puml), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất), [State Order](diagrams/state-order.puml), [Activity Tracking](diagrams/activity-order-tracking.puml) | `GET /orders/:id`; `GET /staff/orders`; `PATCH /staff/orders/:id/status`; code: TBD | Trên main: TBD; local sandbox: INT-T11 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| FR-10 | US-12; UC-13 | [State Order](diagrams/state-order.puml) (chưa triển khai), [Class-01](diagrams/class-domain.puml) (`CANCELLED`), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất) | `GET /orders`; `GET /orders/:id`; `POST /payments` (Should); code: TBD | TBD |
| FR-11 | US-13; UC-14 | [Class-01](diagrams/class-domain.puml) (`Promotion` mở rộng), [Sequence-01](diagrams/sequence-checkout.puml) (note) | `POST /orders` (Should); code: TBD | TBD |
| FR-12 | US-14; UC-15 | [Class-01](diagrams/class-domain.puml) (`LoyaltyTransaction` mở rộng) | Chuyển trạng thái `COMPLETED` (Could); code: TBD | TBD |
| FR-13 | US-15; UC-16 | [Class-01](diagrams/class-domain.puml) (`Product`) | `POST /products`; `PATCH /products/:id`; `PATCH /products/:id/stock` (Could); code: TBD | TBD |
| NFR-01 | US-01, US-17; UC-03 | [ARCH-API](architecture/architecture.md), [ARCH-WEB](architecture/architecture.md) | `GET /products` (mục tiêu p95); code: TBD | TBD |
| NFR-02 | US-05, US-06, US-18; UC-08, UC-09 | [Sequence-01](diagrams/sequence-checkout.puml), [Class-01](diagrams/class-domain.puml), Deploy-01 (TBD), [ARCH-API](architecture/architecture.md), [ARCH-DB](architecture/architecture.md), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất) | JWT, bcrypt, seed: TBD trên main; [Secret Scan](../.github/workflows/secret-scan.yml) | Kiểm thử bảo mật API, minh chứng scan và DB production: TBD; local sandbox: INT-T01/02/08/10/11 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| NFR-03 | US-17, US-18; UC-03 | Deploy-01 (TBD), [ARCH-API](architecture/architecture.md), [ARCH-DB](architecture/architecture.md), [ADR-007](architecture/adr/007-order-payment-design.md) (đề xuất) | `GET /health`; migration/seed; code: TBD | Trên main: TBD; local sandbox: INT-T12 ([minh chứng](verification/sandbox-v2.3/README.md)) |
| NFR-04 | US-01, US-17 | [Activity-01](diagrams/activity-end-to-end.puml), [ARCH-WEB](architecture/architecture.md) | [MenuList](../apps/web/src/components/MenuList.tsx), [CSS](../apps/web/src/app/globals.css), [manifest](../apps/web/src/app/manifest.ts); các màn hình Sprint 2: TBD | [Menu UI tests](../apps/web/src/__tests__/menu.test.tsx) (loading/empty/error); kiểm tra 375 px, cài PWA và biểu mẫu: TBD |
| NFR-05 | US-17, US-18 | Deploy-01 (TBD), [ARCH-CI](architecture/architecture.md) | [CI workflow](../.github/workflows/ci.yml); Docker Compose, CD, HTTPS: TBD | [CI pass](continuous-integration/pr-ci-pass.png), [CI fail](continuous-integration/pr-ci-fail.png) (PR #11; full CI TBD); kiểm thử triển khai: TBD |
| NFR-06 | US-18 | [Sequence-01](diagrams/sequence-checkout.puml), [ARCH-CI](architecture/architecture.md) | [CI workflow](../.github/workflows/ci.yml); backend, integration và E2E: TBD trên main | [Menu component tests](../apps/web/src/__tests__/menu.test.tsx); API/INT/E2E trên main: TBD; [CI pass/fail](continuous-integration/README.md) (pipeline cũ); local sandbox: 276 regression + 16 integration ([minh chứng](verification/sandbox-v2.3/README.md)) |

---

## 3. Nhật ký cập nhật

| Ngày | PR / Nhánh | Người cập nhật | Phần đã điền / Thay đổi |
|---|---|---|---|
| 2026-11-22 | PR #1 (`chore/init-repo-structure`) | Võ Quốc Phong | Khởi tạo cấu trúc 5 cột cho 19 yêu cầu (`FR-01..FR-13`, `NFR-01..NFR-06`), điền danh sách endpoint dự kiến và đặt trạng thái `TBD` cho các tạo phẩm chưa merge lên `main`. |
| 2026-11-23 | `docs/traceability-update` (PR dự kiến) | Tài | Liên kết các tạo phẩm yêu cầu, UML và kiến trúc đã có; giữ `TBD` cho Deploy-01, ARCH-CI, mã nguồn và kiểm thử chưa xác minh. Chưa xác nhận phạm vi chi tiết của từng sơ đồ; cần review đối chiếu FR trước khi merge. |
| 2026-11-25 | PR #9 (`docs/sprint2-contract-design`) | Tài | Cập nhật thiết kế SRS/API/ADR và sơ đồ; khôi phục liên kết ADR sau PR #6. Không xác nhận triển khai. |
| 2026-11-29 | `fix/audit-phase1` (đề xuất) | Tài | Sửa tiêu đề bị lặp, bổ sung liên kết Menu, test UI và workflow CI đã có trên main; giữ TBD cho backend, minh chứng CI chưa merge và phần chưa kiểm chứng. |

| 2026-11-30 | `docs/audit-phase5` (đề xuất) | Tài | Giữ 19 yêu cầu, 5 cột và mã truy vết; bổ sung minh chứng CI PR #11, test sandbox V2.3 và sơ đồ đối chiếu. Chờ review và tích hợp chính thức. |
