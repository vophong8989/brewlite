# BrewLite – Hệ thống đặt đồ uống tại quán cà phê

**Môn học:** Công nghệ Phần mềm – Đại học Sài Gòn (HK I 2026–2027)  
**Đồ án:** Assignment 2 – Requirements to Deployment  
**Nhóm thực hiện:** Phan Tấn Tài (A) & Võ Quốc Phong (B)

---

## 1. Giới thiệu

BrewLite là ứng dụng web đặt đồ uống thiết kế theo hướng **mobile-first / PWA**, hỗ trợ khách hàng xem menu, tùy chỉnh kích cỡ/topping, đặt đơn nhận tại quầy, thanh toán mô phỏng và theo dõi trạng thái đơn hàng thông qua cơ chế cập nhật trạng thái định kỳ (polling); đồng thời hỗ trợ nhân viên quầy tiếp nhận và cập nhật tiến độ pha chế.

**Luồng nghiệp vụ tối thiểu:**

```text
Xem menu → Chọn tùy chọn (Size/Topping) → Giỏ hàng → Đặt đơn → Thanh toán → Theo dõi đơn
```

---

## 2. Công nghệ sử dụng (Tech Stack)

- **Frontend:** Next.js (App Router, TypeScript, mobile-first/PWA; manifest qua `src/app/manifest.ts`, chưa triển khai Service Worker)
- **Backend:** NestJS (TypeScript, Prisma ORM, JWT + Passport, strict request parser (sandbox), `class-validator`, `@nestjs/terminus`, `@nestjs/swagger`)
- **Database:** PostgreSQL
- **Container & CI/CD:** Docker, Docker Compose, GitHub Actions, GHCR, gitleaks
- **Triển khai (Production):** Vercel (Web) + Render Web Service (API) + Render PostgreSQL

---

## 3. Cấu trúc repository (mục tiêu)

Cây bên dưới gồm cả tạo phẩm dự kiến của Sprint 2; không phải danh sách tất cả tệp đang có trên main.

```text
brewlite/
├── apps/
│   ├── web/                        # Next.js mobile-first/PWA
│   └── api/                        # NestJS + Prisma
├── docs/
│   ├── requirements/               # context-and-scope.md, srs.md, user-stories.md, uc-01-checkout.md
│   ├── diagrams/                   # Sơ đồ PlantUML (.puml) và ảnh kết xuất (.svg)
│   ├── architecture/               # architecture.md & adr/001-monorepo.md, ...
│   ├── continuous-integration/     # Minh chứng CI pass, CI fail, PR bị chặn merge
│   ├── backlog.md                  # Product Backlog cho Sprint 1 và Sprint 2
│   ├── api-contract.md             # API Contract
│   ├── traceability-matrix.md      # Ma trận truy vết yêu cầu – thiết kế – code – test
│   ├── deployment.md               # Hướng dẫn triển khai & hạ tầng production
│   ├── security-audit.md           # Kiểm tra bảo mật & quản lý secret
│   ├── release-notes.md            # Ghi chú phát hành phiên bản
│   ├── sprint-review-and-retrospective.md
│   └── assignment-conformance.md   # Bảng tự đối chiếu tiêu chí nghiệm thu
├── tests/                          # Integration test (INT-Txx) & E2E test (E2E-Txx)
├── .github/
│   ├── workflows/                  # ci.yml, cd.yml, secret-scan.yml
│   ├── ISSUE_TEMPLATE/             # Mẫu user story và bug
│   └── PULL_REQUEST_TEMPLATE.md
├── CONTRIBUTING.md
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 4. Hướng dẫn chạy ở máy cá nhân (Local)

1. **Sao chép cấu hình môi trường:**
   ```bash
   cp .env.example .env
   ```
   Cập nhật các giá trị phù hợp trong file `.env` (không commit file `.env`).

2. **Chạy toàn bộ hệ thống bằng Docker Compose:**
   Sẽ bổ sung ở Sprint 2 (tuần 5) sau khi hoàn thiện `docker-compose.yml`.

3. **Chạy frontend Sprint 1:** từ thư mục gốc, với Node.js 22 theo CI:

   ```bash
   cd apps/web
   npm ci
   npm run dev
   ```

   Mở `http://localhost:3000/menu` hoặc `/`. Cấu hình `NEXT_PUBLIC_API_URL` trong `.env.local` của web trỏ đến API đang chạy (ví dụ `http://localhost:3001`). Nếu API chưa có, menu sẽ hiển thị lỗi kết nối; không phải luồng end-to-end đã hoàn thành. Backend chính thức chưa có trên main tại mốc 29/11/2026; hướng dẫn chạy API sẽ bổ sung khi tích hợp.

---

## 5. Kiểm thử (Test)

**Mốc backend local V2.3 (30/11/2026):** 276 regression + 16 Integration Test PostgreSQL thật đạt; 11 endpoint có Swagger. Chưa merge API lên main. [Hướng dẫn, kết quả và giới hạn](docs/verification/sandbox-v2.3/README.md), [API V2.3](docs/api-contract-v2.3.md).

- **Frontend component test:** tại `apps/web`, chạy `npm test` (Jest); `npm run lint` để kiểm tra mã nguồn. Backend test trên main: chờ tích hợp.
- **Integration Test:** đã chạy local trên sandbox, lệnh `npm run test:integration` tại API sau khi tích hợp. CI và E2E (Playwright) chưa nghiệm thu.

---

## 6. Đóng gói (Build)

- **Build Frontend:** tại `apps/web`, cấu hình `NEXT_PUBLIC_API_URL` rồi chạy `npm run build`. Backend build trên main: chờ tích hợp.
- **Build Docker Image cho API:** Sẽ bổ sung ở Sprint 2 (tuần 5).

---

## 7. Triển khai (Deploy), Bảo mật & Hoàn tác (Rollback)

- **Quy tắc khởi động an toàn (dự kiến):** Khi `NODE_ENV=production`, API sẽ từ chối khởi động nếu `JWT_SECRET` hoặc các mật khẩu tài khoản mặc định (`SEED_STAFF_PASSWORD`, `SEED_MANAGER_PASSWORD`) vẫn giữ giá trị mẫu `change-me` hoặc bị bỏ trống. Quy tắc này sẽ được cài đặt cùng khung backend ở Sprint 1 (tuần 3) và chưa có trong mã nguồn hiện tại.
- **Triển khai Production (Vercel + Render + GitHub Actions CD):** Sẽ bổ sung ở Sprint 2 (tuần 5). Tài liệu `docs/deployment.md` sẽ được bổ sung khi triển khai.
- **Quy trình Rollback khi sự cố:** Sẽ bổ sung ở Sprint 2 (tuần 5).

---

## 8. Tài liệu chính

| Tài liệu | Nội dung | Trạng thái |
|---|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | Quy ước nhánh, commit, quy trình PR và Definition of Done (DoD) | Có trong PR khởi tạo repo |
| [docs/backlog.md](docs/backlog.md) | Danh sách công việc (Product & Sprint Backlog) cho Sprint 1 và Sprint 2 | Có trong PR khởi tạo repo |
| [docs/traceability-matrix.md](docs/traceability-matrix.md) | Ma trận truy vết yêu cầu (`FR`/`NFR`) – thiết kế – code – kiểm thử | Đã có trên main; cập nhật truy vết theo tiến độ |
| [docs/requirements/srs.md](docs/requirements/srs.md) | Đặc tả yêu cầu phần mềm (SRS) chức năng và phi chức năng | Đã có trên main; nội dung v1.1 còn chờ chốt khi áp dụng |
| [docs/requirements/user-stories.md](docs/requirements/user-stories.md) | Danh sách User Stories (`US-01..US-18`) và tiêu chí chấp nhận | Đã có trên main; nội dung v1.1 còn chờ chốt khi áp dụng |
| [docs/requirements/uc-01-checkout.md](docs/requirements/uc-01-checkout.md) | Đặc tả chi tiết use-case trọng tâm Đặt và thanh toán đơn hàng (`UC-01`) | Đã có trên main; nội dung v1.1 còn chờ chốt khi áp dụng |
| [docs/architecture/architecture.md](docs/architecture/architecture.md) | Mô tả kiến trúc hệ thống và các quyết định kiến trúc | Đã có trên main; nội dung v1.1 còn chờ chốt khi áp dụng |
| [docs/api-contract.md](docs/api-contract.md) | Đặc tả hợp đồng giao tiếp API (endpoints, request/response, mã lỗi) | Đã có trên main; nội dung v1.1 còn chờ chốt khi áp dụng |

Cột "Trạng thái" được cập nhật khi PR tương ứng merge vào `main`. Tài liệu đã merge không đồng nghĩa quyết định thiết kế đã được cả nhóm phê duyệt hoặc tính năng đã nghiệm thu.

**Giới hạn tại mốc 29/11/2026:** main có Menu Sprint 1, tài liệu và cấu hình CI; backend Sprint 2 đang được kiểm thử riêng trong sandbox. Chưa xác nhận luồng end-to-end, CD, production hay khả năng cài đặt PWA. Khi FR-10 chưa triển khai, đơn PENDING bỏ dở có thể tiếp tục giữ tồn kho; không có cơ chế tự hoàn kho.

**Đối chiếu 30/11/2026:** [ma trận sandbox V2.3](docs/traceability-v2.3.md), [ADR-007 bổ sung](docs/architecture/adr/007-sandbox-v2.3-addendum.md), [CI evidence PR #11](docs/continuous-integration/README.md). Các tạo phẩm deployment và API trên main vẫn chờ tích hợp.
