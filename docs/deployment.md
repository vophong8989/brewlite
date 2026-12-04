# Triển khai BrewLite — Render, Vercel và GHCR

**Trạng thái (04/12/2026):** CD #3 main `0b71498` đã PASS gate/image/deploy, gồm smoke API/HTTPS/browser chỉ đọc. [Minh chứng](verification/production-20261204/cd-production.md) · [Deploy-01](diagrams/deployment-production.md). Đây là hướng dẫn vận hành, chưa phải nghiệm thu toàn bộ Task 5.4. Web: https://brewlite-iota.vercel.app; API: https://brewlite-api-2ifr.onrender.com. PostgreSQL 16 Singapore; external access và credential chưa xử lý được xác nhận.

## 1. Quy trình và phạm vi

Main đã có CI Full Stack (PR #19, merge `26d5718`, ảnh PR xác nhận 2 checks PASS). CD chỉ nhận CI thành công từ push main của chính repository, hoặc chạy thủ công từ main. Job gate kiểm tra SHA hiện tại của main và cả CI/Secret Scan thành công cho đúng SHA. Không nhận deploy từ PR. Job image build Dockerfile API và push `ghcr.io/vophong8989/brewlite-api:sha-<full-sha>` bằng `GITHUB_TOKEN`; không cấp PAT riêng cho GHCR nếu quyền package của repo đủ. Lưu digest từ log push. Tag SHA không phải tag release semver; khi nghiệm thu xong mới tạo release/tag và thêm tag semver trỏ tới digest đã xác nhận.

Chọn Render **Git-backed Docker** (build đúng commit SHA qua Render API), không yêu cầu Render pull GHCR; GHCR là tạo phẩm phân phối/rollback tham chiếu, không khẳng định digest đó là image đang chạy Render. Vercel build từ checkout cùng SHA bằng CLI rồi deploy prebuilt. Tắt auto-deploy của hai nhà cung cấp để không vượt CI. Chỉ deploy cloud khi repository variable `DEPLOY_ENABLED=true`; mặc định không đặt hoặc false. Không bật trước khi hoàn tất mục 2–4. Lần tạo tài nguyên đầu tiên có thể cần deploy bootstrap bằng dashboard; ghi rõ đó là bootstrap, không phải minh chứng CD.

## 2. Chuẩn bị tài khoản và PostgreSQL

- Chủ repo Phong dùng tài khoản GitHub của mình, tạo Render và Vercel cho đồ án, cấp quyền cho thành viên phù hợp. Không gửi token, mật khẩu hoặc connection string vào chat, commit, screenshot hay PR.
- Render: tạo PostgreSQL tại cùng region với API. Chọn PostgreSQL 16 nếu còn được cung cấp, hoặc phiên bản hỗ trợ sau khi kiểm tra tương thích. Chọn gói phù hợp chi phí; free DB theo tài liệu Render hiện hết hạn 30 ngày, không phải lưu trữ vĩnh viễn. Theo dõi ngày hết hạn, backup/phương án tái tạo menu trước demo; không lưu dữ liệu thật của khách.
- Trong Networking/Access Control của database, xóa toàn bộ IP allowlist cho external access; không cho `0.0.0.0/0`. Dùng Internal Database URL giữa API và DB cùng region. Không cấp external URL cho CI/Vercel. Chụp minh chứng cấu hình đã che mọi thông tin xác thực.

## 3. Render API

Tạo Web Service từ GitHub repo `vophong8989/brewlite`, branch `main`, runtime Docker, Root Directory `apps/api`, Dockerfile Path `./Dockerfile`, Docker Build Context `.` (các đường dẫn tương đối root). Kiểm tra preview build context trong dashboard. Chọn region cùng database, free nếu đáp ứng. Tắt Auto-Deploy. Health Check Path `/health`. Giữ Docker CMD mặc định; không override. Render cấp URL HTTPS và PORT; có thể đặt PORT=3001 hoặc dùng PORT Render cấp. Nest listen trên mọi interface. Copy service ID `srv-...` (không phải API key) và public origin thực tế không có dấu `/` cuối.

Biến môi trường trong Render (không trong GitHub repo):

| Tên | Giá trị |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Internal Database URL của DB cùng region |
| `JWT_SECRET` | ngẫu nhiên mạnh, ít nhất 32 ký tự |
| `JWT_EXPIRES_IN` | `1h` |
| `CORS_ORIGIN` | HTTPS origin production Vercel thực tế; không wildcard |
| `PAYMENT_ALLOW_SIMULATE` | `false` (vẫn là thanh toán mô phỏng, không nhận tiền thật) |
| `SEED_ON_START` | `true` **chỉ khi khởi tạo**; chuyển `false` sau khi menu và tài khoản đã có |
| `SEED_STAFF_EMAIL`, `SEED_MANAGER_EMAIL` | hai email riêng biệt chưa đăng ký |
| `SEED_STAFF_PASSWORD`, `SEED_MANAGER_PASSWORD` | hai mật khẩu mạnh riêng, lưu trong Render khi seed, không dùng mẫu |

Docker CMD chạy `prisma migrate deploy` trước khi API listen, chỉ seed khi cờ true. Không dùng `migrate reset`, `db push`, hoặc seed trong CI production. Seed upsert không reset stock và không thay mật khẩu/role tài khoản đã tồn tại; kiểm tra đúng role sau khởi tạo. Sau bootstrap đặt `SEED_ON_START=false`, bỏ mật khẩu seed khỏi cấu hình nếu không cần, lưu thông tin đăng nhập an toàn. Thay đổi biến môi trường có thể kích hoạt redeploy qua dashboard, nên thực hiện trong giai đoạn bootstrap và ghi nhận trước khi bật CD. Kiểm tra `/health` trả `{"status":"ok","db":"up"}` và `/products` có danh mục. Swagger phải tắt ở production.

## 4. Vercel frontend

Tạo project độc lập để CLI quản lý (không nối Git auto-deploy). Có thể tạo bằng `vercel project add` và `vercel link` tại `apps/web`; dùng dashboard để lấy project ID, team/org ID và domain production đã cấp/đặt trước. Project framework Next.js, Node 22 nếu được hỗ trợ, Root Directory là `.` (không nhập `apps/web` lần nữa vì workflow chạy trong thư mục này). Không override build/output nếu không cần. Nếu đã import repo với Root Directory `apps/web`, phải sửa cài đặt hoặc dùng project CLI riêng; tránh build sai thư mục. Không bật auto-deploy song song. Domain production phải truy cập công khai qua HTTPS cho giảng viên, không cần đăng nhập Vercel; chỉ mở domain production, không mở preview bí mật.

Đặt Production Environment Variables: `NEXT_PUBLIC_API_URL` là origin Render thực tế, `NEXT_PUBLIC_ALLOW_SIMULATE=false`. Hai biến public này được đưa vào bundle ở thời điểm build; không dùng tiền tố NEXT_PUBLIC cho bí mật. Đồng bộ `CORS_ORIGIN` của Render với domain production Vercel chính xác. Các origin có thể dùng trước khi deploy bootstrap, nhưng phải kiểm tra domain thực tế trong dashboard. Workflow dùng `vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod`. CLI được cài vào thư mục tạm và pin bằng variable phiên bản chính xác do nhóm chọn; kiểm tra Node 22 tương thích. Dùng `npm view vercel version` lấy phiên bản ổn định hiện có, ghi nguyên số x.y.z vào variable, không dùng chữ latest. Lần đầu kiểm thử CD có thể phát hiện khác biệt CLI/build hoặc hạn chế gói dịch vụ; không đánh dấu deploy thành công trước smoke.

## 5. GitHub Actions Settings

Repository → Settings → Secrets and variables → Actions. Tạo repository variables (không phải secrets):

| Variable | Giá trị |
|---|---|
| `DEPLOY_ENABLED` | `false` lúc chuẩn bị; `true` khi đủ tất cả cấu hình và bootstrap |
| `PRODUCTION_API_URL` | origin HTTPS Render thực tế, không slash cuối |
| `PRODUCTION_WEB_URL` | origin HTTPS Vercel thực tế, không slash cuối |
| `RENDER_SERVICE_ID` | service ID từ Render |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | ID thật từ project settings / `.vercel/project.json` (không commit file này) |
| `VERCEL_CLI_VERSION` | `68.5.0` (phiên bản nhóm chọn khi chạy CD #3) |

Tạo Actions secrets `RENDER_API_KEY` (Render Account Settings → API Keys) và `VERCEL_TOKEN` (Vercel Account Settings → Tokens, scope tối thiểu có quyền deploy project). Hạn chế tuổi token và quyền, không in ra log. Có thể đặt secret trong environment `production` nếu gói GitHub hỗ trợ; cấu hình chỉ cho phép main và reviewer nếu có. Nếu không, dùng repository secrets và giữ branch protection; workflow vẫn kiểm tra main và CI. GHCR dùng token tự động của Actions, job image có `packages: write`. Nếu 403, kiểm tra Actions policy/package Settings → Manage Actions access, cấp quyền repo đúng; không mở public package chỉ để chữa lỗi. Không tắt required checks.

## 6. Chạy và nghiệm thu

1. Merge PR CD sau CI và Secret Scan PASS/review. Run CD tự động trên main sẽ kiểm tra gate, build/push image, bỏ qua deploy nếu chưa bật. Lưu URL run, SHA, tag và digest. Nếu fail, xem log đúng bước; không bỏ qua gate.
2. Sau khi cấu hình cloud xong, bật variable `DEPLOY_ENABLED=true`. Actions → CD → Run workflow → `main`. Chỉ chạy nếu main đã có CI + Secret Scan PASS. CD cũng tự chạy trên push main sau CI pass. Không chạy song song deploy thủ công.
3. Job deploy kiểm tra cấu hình, chuẩn bị Vercel prebuilt trước khi thay API. Render API trả deploy ID; workflow đợi trạng thái live và đúng commit, sau đó kiểm tra health/catalog/CORS, rồi deploy Vercel. Smoke thử HTTPS và tải menu thật bằng Chromium 375 px; không tạo tài khoản hoặc đơn production trong CI. Cả API và frontend phải dùng cùng SHA. Không coi HTTP 200 của phiên bản cũ là đủ: Render xác nhận commit, Vercel deploy chính output build từ SHA.
4. Ghi URL production, API/health, run link, Render deploy ID, Vercel deployment URL, SHA và digest. Chụp ảnh menu/health, CORS, database external access đã tắt và log migration. Kiểm tra thực tế cold start, thiết bị mobile, quyền STAFF/MANAGER, thao tác demo bằng tài khoản mẫu; smoke tự động chỉ đọc, không thay thế nghiệm thu nghiệp vụ, security audit hoặc đo p95. Không chạy E2E R3 tạo đơn nhiều lần trên production.
5. Nếu lỗi, workflow thất bại. Có thể API đã đổi nhưng frontend chưa đổi hoặc ngược lại. Làm theo [rollback](rollback-guide.md); không tự động reset DB. Chưa đủ bằng chứng thì không gắn release nghiệm thu.

## 7. Trạng thái bàn giao

| Hạng mục | Bằng chứng cần lưu |
|---|---|
| CD gate + GHCR | Run main thành công, tag SHA và digest |
| URL frontend, API, health | URL thực tế sau deploy; ảnh trình duyệt |
| DB private | Access control, internal URL (che thông tin) |
| Smoke production | Log CD, mã deploy Render/Vercel, browser menu |
| Rollback | Hướng dẫn và lần diễn tập an toàn nếu có |
| Release | Tag semver + release notes sau nghiệm thu |

Nguồn tham khảo chính thức: [Render Docker](https://render.com/docs/docker), [Render Deploy API](https://api-docs.render.com/reference/create-deploy), [Render PostgreSQL](https://render.com/docs/postgresql-creating-connecting), [Render free](https://render.com/docs/free), [Vercel GitHub Actions](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel), [GitHub workflow runs API](https://docs.github.com/en/rest/actions/workflow-runs). URL production ghi nhận từ minh chứng; kiểm tra lại lúc demo. CD #3 kích hoạt thủ công; CD #6 kích hoạt workflow_run trên c343606 và PASS. Raw log/digest chưa lưu đầy đủ. [Final 1](verification/final-20261204/README.md).
