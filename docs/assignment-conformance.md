# Bảng đối chiếu Assignment 2 — Requirements to Deployment

Nguồn: đề `Assignment2-BrewLite.pdf`, ver 1.0, mục 3–9; kế hoạch nhóm v3 ngày 16/11/2026; snapshot main c343606 và bộ minh chứng ngày 04/12/2026. Đây là tự rà soát, không phải điểm của giảng viên. Đề có 5 task, mỗi task 2 điểm; không quy đổi số file thành điểm. Tạo phẩm task trước phải có trên repo trước khi nghiệm thu truy vết task sau.

| Task | Tiêu chí chính | Tạo phẩm hiện có | Đánh giá / việc còn lại |
|---|---|---|---|
| 1.1 | Bối cảnh, stakeholder, in/out scope, giả định/ràng buộc | [Context](requirements/context-and-scope.md) | Có tài liệu |
| 1.2 | FR/NFR, MoSCoW, AC, use-case tổng quát | [SRS](requirements/srs.md), [User Stories](requirements/user-stories.md), [Use case](diagrams/usecase-overview.puml) | Có tài liệu; phân biệt AC chưa đạt |
| 1.3 | Checkout use-case, actor, trigger, điều kiện, luồng chính/thay thế/ngoại lệ | [UC-01](requirements/uc-01-checkout.md), [UCD](diagrams/usecase-checkout.puml) | Có tạo phẩm |
| 2.1 | Activity, swimlane, hết hàng/chưa login/thanh toán fail | [Activity](diagrams/activity-end-to-end.puml), [SVG](diagrams/activity-end-to-end.svg) | Có tạo phẩm |
| 2.2 | Sequence checkout, JWT, transaction, alt, idempotency | [Sequence](diagrams/sequence-checkout.puml), [SVG](diagrams/sequence-checkout.svg) | Có tạo phẩm |
| 2.3 | Domain class, multiplicity, enum, Promotion/LoyaltyTransaction | [Class](diagrams/class-domain.puml), [SVG](diagrams/class-domain.svg) | Có mô hình, phần mở rộng chưa có code |
| 3.1 | C4/layer, ADR, logging, health, config, trade-off | [Architecture](architecture/architecture.md), [ADR](architecture/adr) | Có tạo phẩm |
| 3.2 | Deployment UML đúng hạ tầng thực tế, source + render | [Deploy-01](diagrams/deployment-production.puml), [SVG](diagrams/deployment-production.svg), [truy vết](diagrams/deployment-production.md) | Đã merge PR #22; cập nhật mốc CD #6 |
| 4.1 | Monorepo, PR, backlog, branch protection, DoD | [Backlog](backlog.md), [CONTRIBUTING](../CONTRIBUTING.md), [.env.example](../.env.example) | Có repo; cần lưu board và xác minh branch protection hiện tại |
| 4.2 | Quản lý tài liệu qua commit/PR | [Traceability](traceability-matrix.md) và lịch sử PR | Có tạo phẩm; xác minh thứ tự merge task và quyền truy cập |
| 4.3 | GET products/detail, menu mobile-first, seed, unit test | [Products](../apps/api/src/products), [Menu](../apps/web/src/app/menu/page.tsx), [Evidence](evidence-index.md) | Local Sprint 1 51/51, PR #16 merge |
| 4.4 | CI install/lint/test/build, PR lỗi bị chặn, ảnh pass/fail | [CI](../.github/workflows/ci.yml), [minh chứng](continuous-integration/README.md) | CI #28 Success; ảnh lịch sử; lưu log chi tiết và kiểm tra required checks |
| 5.1 | MVP hoàn chỉnh checkout, xác thực, mock payment, tracking, lỗi | [API](api-contract-v2.7.md), [R3](verification/frontend-sprint2.md) | Có luồng Must, local PASS; FR mở rộng chưa hoàn thiện |
| 5.2 | Unit, integration, E2E, migration/seed, Compose, health | [Integration](../apps/api/test/integration/brewlite.integration.cjs), [E2E](../tests/e2e/smoke.cjs), [Compose](../compose.yaml) | Clean clone main c343606, DB mới, E2E PASS (có cache); tên file compose.yaml tương đương về chức năng docker-compose.yml trong đề, cần xác nhận nếu chấm tên file cứng |
| 5.3 | Quality gate, image tag/registry, deploy qua secret, migration an toàn, smoke, rollback | [CD](../.github/workflows/cd.yml), [Rollback](rollback-guide.md) | CD #3 thủ công và CD #6 tự động PASS; rollback chưa diễn tập |
| 5.4 | HTTPS web/API/health, DB private, secret, README, release/tag, demo, review/retro | [Production](verification/production-20261204/README.md), [README](../README.md), [Release notes](release-notes.md), [Review/Retro](sprint-review-and-retrospective.md) | Production CD #6 PASS; external access đã chặn theo dashboard, health/menu sau khóa và credential còn mở; chưa có tag/demo cuối |

## Checklist nộp theo mục 9.1

| Hồ sơ | Trạng thái |
|---|---|
| Link repository, quyền giảng viên | Có [repo](https://github.com/vophong8989/brewlite); quyền chấm cần xác nhận |
| SRS, UC, traceability | Có, cập nhật minh chứng production |
| Activity, sequence, class, deployment | Có 4 loại sơ đồ; deployment đã merge #22 |
| Source FE/BE/migrations | Có |
| Unit/integration/E2E | Có, log local PASS |
| CI/CD thành công | CI PASS, CD #6 tự động PASS; lưu raw log |
| URL production/API/health | Có URL đã ghi nhận; kiểm tra lại lúc chấm |
| Release notes, README, rollback | Tài liệu có trong gói dự thảo; tag chưa xác nhận |
| Video/demo và Sprint Retrospective | Retro dự thảo, demo/video chưa có minh chứng cuối |

NFR-01 p95 PASS; mobile/PWA local PASS; production PWA chưa xác nhận nguồn. External DB access đã chặn theo dashboard, hậu kiểm/credential còn mở. Audit mới đã vá Critical; rollback chưa diễn tập. CD #6 tự động PASS. [Final 1](verification/final-20261204/README.md). Không thay đổi yêu cầu SRS để làm đẹp kết quả. Quyết định bỏ Should/Could cần hai thành viên thống nhất. [Security audit](security-audit.md) và [minh chứng](evidence-index.md).

## Cập nhật trạng thái minh chứng ngày 04/12 (sau PR #27)

Task 4.1/4.4: Project Board tổng hợp cuối kỳ, branch protection required `ci`, CI full-stack 348 test + Compose/E2E PASS. Task 5.3/5.4: CD f473c2f gate/image/deploy/smoke PASS, có digest, Vercel ignored build, negative connection PostgreSQL và HTTP health/menu. [Minh chứng mới](verification/final-20261204-followup/README.md). Các nhận định thiếu minh chứng tương ứng ở các mốc trước là lịch sử. Credential rotation chưa thực hiện; demo, tag/release, quyền GV và phê duyệt review/retro chưa xác nhận.

## Cập nhật mốc nghiệm thu sau PR #28

[CI #47 / CD #10](verification/final-20261204-release-candidate/README.md) trên `8d3ff13`: CI/Secret Scan, 348 test, Compose, E2E, CD và smoke PASS. Bổ sung chứng cứ Task 4.4 và 5.2–5.4, thay trạng thái thiếu log ở các mốc cũ. Release, demo, quyền GV và xác nhận nhóm vẫn chờ; credential chưa xoay.
