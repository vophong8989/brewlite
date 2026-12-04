# Deploy-01 — Deployment diagram production

![Deploy-01](deployment-production.svg)

Nguồn [PlantUML (Graphviz DOT)](deployment-production.puml). File dùng `@startdot` để mô tả các UML deployment node, execution environment, artifact và liên kết; SVG được render trực tiếp bằng Graphviz từ cùng nội dung DOT. Không cần tải thư viện C4. Render lại bằng PlantUML có Graphviz hoặc trích phần giữa `@startdot`/`@enddot` và chạy `dot -Tsvg`.

## Truy vết Task 3.2

| Node / artifact | Thành phần và mã nguồn | Giao thức / trách nhiệm |
|---|---|---|
| Browser / PWA | [ARCH-WEB](../architecture/architecture.md), [web](../../apps/web) | HTTPS 443, tải giao diện và gọi REST API từ trình duyệt; PWA local đã cài, nguồn production chưa xác nhận |
| Vercel CDN/runtime | [ADR-004](../architecture/adr/004-nen-tang-deploy.md), [web](../../apps/web), [CD](../../.github/workflows/cd.yml) | CLI 68.5.0, prebuilt production cùng SHA; biến public được build vào web |
| Render Docker API | [ARCH-API](../architecture/architecture.md), [Dockerfile](../../apps/api/Dockerfile), [API](../../apps/api/src) | HTTPS 443 qua Render, cổng runtime PORT; health/log; JWT và CORS |
| PostgreSQL | [ARCH-DB](../architecture/architecture.md), [Prisma](../../apps/api/prisma/schema.prisma), [migrations](../../apps/api/prisma/migrations) | PostgreSQL 5432, persistent storage managed; internal URL theo thiết kế, external traffic blocked theo dashboard và negative connection đã ghi nhận; credential rotation còn mở |
| Local Compose | [compose.yaml](../../compose.yaml) | Web/API bind loopback, DB không publish host port, volume demo-data; tách production |
| GitHub CI/CD | [CI](../../.github/workflows/ci.yml), [Secret Scan](../../.github/workflows/secret-scan.yml), [CD](../../.github/workflows/cd.yml) | CI gate đúng SHA, biến/secrets, log Actions, deploy Render/Vercel |
| GHCR | [CD job image](../../.github/workflows/cd.yml) | Image theo SHA, không có đường pull GHCR → Render; Render build từ Git |
| Smoke | [HTTP](../../scripts/cd/production-smoke.sh), [Browser](../../scripts/cd/browser-smoke.cjs), [Render deploy](../../scripts/cd/render-deploy.sh) | Chờ live có giới hạn, xác minh SHA, GET chỉ đọc, không thay dữ liệu production |

Mốc nghiệm thu CD: [CD #3](https://github.com/vophong8989/brewlite/actions/runs/47181544437), main `0b71498`, ngày 04/12/2026. Cập nhật theo [Final 1](../verification/final-20261204/README.md): CD #6 tự động PASS trên c343606. Sơ đồ phân biệt kết nối vận hành (nét liền) và điều phối triển khai (nét đứt); ghi chú DB là rủi ro, không phải kết nối vận hành được phê duyệt. Cấu hình internal URL và persistent storage là kiến trúc managed DB, không khẳng định đã diễn tập backup/restore. [Minh chứng](../verification/production-20261204/cd-production.md).

Cập nhật mốc sơ đồ: [CD #10](https://github.com/vophong8989/brewlite/actions/runs/47320009118), main `8d3ff13`; API HTTPS/health/catalog/CORS và production HTTP/browser smoke PASS. [Minh chứng](../verification/final-20261204-release-candidate/README.md). Negative connection ở mốc trước, credential chưa đổi; không xác nhận rollback production.
