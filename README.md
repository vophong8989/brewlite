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

## 3. Cấu trúc repository

Cây bên dưới mô tả các tạo phẩm chính, không liệt kê mọi file. [Deployment diagram](docs/diagrams/deployment-production.md) và [minh chứng CD #3](docs/verification/production-20261204/cd-production.md) đã bổ sung (chờ review).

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
├── compose.yaml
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
    Dùng `compose.yaml` cho demo local, không dùng trên production. Từ gốc repo, với Docker Desktop đang chạy, dùng PowerShell dưới đây để tạo cấu hình mới nếu chưa có, rồi khởi động. Không dùng chung DB production.

   ```powershell
   if (!(Test-Path .env.demo)) {
       $values = @(
           'DEMO_WEB_PORT=33000', 'DEMO_API_PORT=33001'
       )
       foreach ($key in 'DEMO_DB_PASSWORD','DEMO_JWT_SECRET','DEMO_STAFF_PASSWORD','DEMO_MANAGER_PASSWORD') {
           $values += "$key=$([Guid]::NewGuid().ToString('N'))$([Guid]::NewGuid().ToString('N'))"
       }
       $values | Set-Content -Encoding ASCII .env.demo
   }
   docker compose --env-file .env.demo -p brewlite-demo up -d --build
   ```

   Mở `http://localhost:33000/menu`, API `http://localhost:33001/health`. Dùng cổng khác nếu bị trùng (đồng bộ cấu hình). Tài khoản demo STAFF là `staff@brewlite.local`, MANAGER là `manager@brewlite.local`, mật khẩu xem tại `.env.demo` trên máy. Không commit hoặc gửi file này. Dừng bằng `docker compose --env-file .env.demo -p brewlite-demo down` (không xóa volume).

3. **Chạy frontend trực tiếp (không dùng Compose):** từ thư mục gốc, với Node.js 22 theo CI:

   ```bash
   cd apps/web
   npm ci
   npm run dev
   ```

   Mở `http://localhost:3000/menu` hoặc `/`. Cấu hình `NEXT_PUBLIC_API_URL` trong `.env.local` của web trỏ đến API đang chạy (ví dụ `http://localhost:3001`). Nếu API chưa có, menu sẽ hiển thị lỗi kết nối; không phải luồng end-to-end đã hoàn thành. Frontend Sprint 2 cần Backend V2.7.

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

**Mốc PR Sprint 2 (01/12/2026, PR #17 đã merge):** 301 regression + 17 Integration Test PostgreSQL = 318/318 PASS local. [Minh chứng V2.7](docs/verification/integrated-v2.7/README.md), [API V2.7](docs/api-contract-v2.7.md). Kết quả local không thay thế CI.

- API: `npm run lint`, `npm test`, `npm run build` tại `apps/api`.
- Integration: `node test/integration/run.cjs --local` tại `apps/api`, Docker đang chạy. Dùng DB thử nghiệm riêng 55433.
- Web: `npm test`, `npm run lint` tại `apps/web` (21/21 PASS local).
- Browser smoke: [minh chứng R3 và cách chạy](docs/verification/frontend-sprint2.md). Chỉ chạy trên DB demo riêng; cài Playwright ngoài dependency của ứng dụng: `npm install --prefix tmp/browser-tools --no-save --package-lock=false playwright@1.51.1`; chạy `node tmp/browser-tools/node_modules/playwright/cli.js install chromium`; trong PowerShell đặt `$env:BREWLITE_PLAYWRIGHT_MODULE = (Join-Path (Get-Location).Path 'tmp/browser-tools/node_modules/playwright')` rồi `node tests/e2e/smoke.cjs`. Dùng `.env.demo` của project demo đang chạy.
- CI mở rộng: bắt buộc lint/test/build, migration/seed, 17 PostgreSQL Integration Test, Docker Compose và Playwright R3. Xem [quy trình CI](docs/continuous-integration/README.md). PR #19 đã merge tại `26d5718` với 2 checks PASS (ảnh PR ngày 03/12/2026); lưu log chi tiết/main run để nghiệm thu.

---

Mốc 04/12/2026 sau PR #23/#24: 339 test local PASS, E2E 4 nhóm PASS từ clean clone c343606 với database demo mới và Docker cache; p95 trước hotfix 91,98 ms. [Minh chứng Final 1](docs/verification/final-20261204/README.md).

## 6. Đóng gói (Build)

- Web: `npm run build` tại `apps/web`, cấu hình `NEXT_PUBLIC_API_URL`.
- API: `npm run build` tại `apps/api`.
- Docker API: từ gốc repo `docker build -t brewlite-api:local apps/api`. CI mở rộng build cả API và web qua Compose; cả hai image đã build thành công trong Compose local, PR #19 đã merge với 2 checks PASS.

---

## 7. Triển khai (Deploy), Bảo mật & Hoàn tác (Rollback)

- **Bảo mật API:** production kiểm tra JWT secret (ít nhất 32 ký tự, không dùng giá trị mẫu), CORS origin cụ thể và tắt tùy chọn mô phỏng kết quả thanh toán. Seed production yêu cầu mật khẩu tài khoản riêng khi chạy seed. Rate limit auth theo socket IP và process; cần kiểm tra proxy khi deploy. Swagger chỉ bật ngoài production. Thanh toán vẫn là mô phỏng, không giao dịch tiền thật.
- **Triển khai Production (Vercel + Render + GitHub Actions CD):** [Hướng dẫn triển khai](docs/deployment.md) và [workflow CD](.github/workflows/cd.yml) đã được chuẩn bị. Gate kiểm tra đúng SHA main + CI/Secret Scan; GHCR lưu image theo SHA; deploy cloud chỉ chạy khi `DEPLOY_ENABLED=true`. CI #28 và CD #1 gate/image thành công ở `cfe33b6`; job deploy bị skipped. Render và Vercel đã bootstrap; CD #3 main 0b71498 (workflow_dispatch) triển khai và smoke chỉ đọc PASS. [Chi tiết CD](docs/verification/production-20261204/cd-production.md). Xem [minh chứng production](docs/verification/production-20261204/README.md).
- **Quy trình Rollback khi sự cố:** [Hướng dẫn rollback](docs/rollback-guide.md); chưa diễn tập production.

### Địa chỉ production ghi nhận ngày 04/12/2026

- Frontend: [https://brewlite-iota.vercel.app](https://brewlite-iota.vercel.app)
- API: [https://brewlite-api-2ifr.onrender.com](https://brewlite-api-2ifr.onrender.com)
- Health: [https://brewlite-api-2ifr.onrender.com/health](https://brewlite-api-2ifr.onrender.com/health)

Render Live, Vercel Ready, PostgreSQL Available; SQL có 3 migration hoàn tất và snapshot cuối 3 đơn COMPLETED/3 thanh toán SUCCESS. Chưa đối chiếu từng giao dịch; cần xác minh lại menu và health lúc demo. Không dùng các URL database hoặc credential trong README. Database external access đã chặn theo Render dashboard; hậu kiểm health/menu và credential rotation còn mở theo [security audit](docs/security-audit.md). Free tier có cold start và giới hạn thời gian lưu DB; cần đảm bảo URL hoạt động lúc chấm.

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
| [Release notes](docs/release-notes.md) | Ứng viên v1.0.0 | Dự thảo, chưa tag |
| [Sprint Review & Retrospective](docs/sprint-review-and-retrospective.md) | Tổng kết sprint | Dự thảo chờ nhóm duyệt |
| [Assignment conformance](docs/assignment-conformance.md) | Đối chiếu đề bài | Bảng tự rà soát |
| [Security audit](docs/security-audit.md) | Rà soát bảo mật | Còn việc cần xử lý |
| [Evidence index](docs/evidence-index.md) | Danh mục minh chứng local/CI/production | Cập nhật theo mốc |

Cột "Trạng thái" được cập nhật khi PR tương ứng merge vào `main`. Tài liệu đã merge không đồng nghĩa quyết định thiết kế đã được cả nhóm phê duyệt hoặc tính năng đã nghiệm thu.

**Giới hạn tại mốc sau PR #18 (03/12/2026):** V2.7 và Frontend Sprint 2 đã chạy cùng nhau local. [Minh chứng R3](docs/verification/frontend-sprint2.md) · [Truy vết](docs/traceability-matrix.md). PR #17 và #18 đã merge với 2 checks PASS mỗi PR. Mốc 04/12: có minh chứng bootstrap production, CI main và GHCR; CD #3 deploy/smoke PASS; CD #6 tự động PASS trên c343606; PWA local cài đặt thành công; nguồn production của ảnh app thứ hai chưa xác nhận. [Final 1](docs/verification/final-20261204/README.md). FR-02 mới lọc danh mục phía client, chưa có lọc giá hoặc query API; FR-10/11/12/13 chưa triển khai. Đơn PENDING bỏ dở có thể giữ tồn kho. Thanh toán là mô phỏng, không dùng tiền thật.
