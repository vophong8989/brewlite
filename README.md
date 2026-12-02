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
- **Backend:** NestJS (TypeScript, Prisma ORM, JWT + Passport, strict request parser, `class-validator`, `@nestjs/terminus`, `@nestjs/swagger`)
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

   Mở `http://localhost:3000/menu` hoặc `/`. Cấu hình `NEXT_PUBLIC_API_URL` trong `.env.local` của web trỏ đến API đang chạy (ví dụ `http://localhost:3001`). Nếu API chưa có, menu sẽ hiển thị lỗi kết nối; không phải luồng end-to-end đã hoàn thành. Backend Sprint 1 đã merge PR #16; Sprint 2 nằm trong PR tích hợp V2.7 này.

4. **Chạy API local (Sprint 2):** cần PostgreSQL 16 đang chạy, database local riêng đã tạo, Node 22. Trong `.env` gốc đặt `DATABASE_URL` đúng DB local, `JWT_SECRET` ngẫu nhiên đủ dài, `CORS_ORIGIN=http://localhost:3000`, `PORT=3001`, `NODE_ENV=development`. Đặt mật khẩu seed riêng cho STAFF/MANAGER nếu cần demo; không dùng thông tin production. `PAYMENT_ALLOW_SIMULATE=true` chỉ dùng local/demo.

   Từ gốc repo (PowerShell):

   ```powershell
   cd apps/api
   npm.cmd ci
   npm.cmd run prisma:generate
   node node_modules/dotenv-cli/cli.js -e ../../.env -- node node_modules/prisma/build/index.js migrate deploy
   npm.cmd run prisma:seed
   npm.cmd run start:dev
   ```

   API: `http://localhost:3001/health`, Swagger: `http://localhost:3001/api-docs`. Không chạy migration/seed trên DB production từ hướng dẫn local. Seed không reset tồn kho hiện có.

---

## 5. Kiểm thử (Test)

**Mốc PR Sprint 2 (01/12/2026):** 301 regression + 17 Integration Test PostgreSQL = 318/318 PASS local. [Minh chứng V2.7](docs/verification/integrated-v2.7/README.md), [API V2.7](docs/api-contract-v2.7.md). Kết quả local không thay thế CI hoặc E2E.

- API: `npm run lint`, `npm test`, `npm run build` tại `apps/api`.
- Integration: `node test/integration/run.cjs --local` tại `apps/api`, Docker đang chạy. Dùng DB thử nghiệm riêng 55433.
- Web: `npm test`, `npm run lint` tại `apps/web`.
- CI hiện kiểm tra lint/test/build, migration/seed và Docker build; chưa gọi integration runner. E2E chưa nghiệm thu.

---

## 6. Đóng gói (Build)

- Web: `npm run build` tại `apps/web`, cấu hình `NEXT_PUBLIC_API_URL`.
- API: `npm run build` tại `apps/api`.
- Docker API: từ gốc repo `docker build -t brewlite-api:local apps/api`. Sprint 1 đã build thành công; V2.7 sau tích hợp chờ CI build image.

---

## 7. Triển khai (Deploy), Bảo mật & Hoàn tác (Rollback)

- **Bảo mật API:** production kiểm tra JWT secret (ít nhất 32 ký tự, không dùng giá trị mẫu), CORS origin cụ thể và tắt tùy chọn mô phỏng kết quả thanh toán. Seed production yêu cầu mật khẩu tài khoản riêng khi chạy seed. Rate limit auth theo socket IP và process; cần kiểm tra proxy khi deploy. Swagger chỉ bật ngoài production. Thanh toán vẫn là mô phỏng, không giao dịch tiền thật.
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

**Giới hạn tại mốc 01/12/2026:** PR #16 đã merge backend Sprint 1; V2.7 đã kiểm thử local sau tích hợp, chờ review/CI/merge. Frontend snapshot vẫn là menu Sprint 1. Chưa xác nhận E2E, CD, production, PWA cài đặt. FR-02/10/11/12/13 chưa triển khai backend; đơn PENDING bỏ dở có thể giữ tồn kho. [Truy vết hiện tại](docs/traceability-matrix.md) · [Minh chứng lịch sử V2.3](docs/verification/sandbox-v2.3/README.md).
