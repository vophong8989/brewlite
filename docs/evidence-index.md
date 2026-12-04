# Danh mục minh chứng BrewLite

Mốc rà soát: 04/12/2026. Bản gốc do nhóm lưu riêng; các tài liệu liên kết là tóm tắt có thể công khai. Không chép transcript có mật khẩu, token, đường dẫn cá nhân hoặc ảnh chứa credential vào repo.

| ID | Mốc/nguồn gốc | Kết quả đã ghi nhận | Tài liệu trong repo |
|---|---|---|---|
| EV-01 | `Phong-Sprint1-Trial-20261130-224523-449.zip`, Unit/Smoke/Status | 51/51, 6 suites; migrate, seed, 5 API smoke và Docker build local đạt | [CI và lịch sử](continuous-integration/README.md), PR #16 |
| EV-02 | `V2.7-Trial-20261130-212154-107.zip` | 301 regression, 17 integration, thử nghiệm V2.7 local | [V2.7](verification/integrated-v2.7/README.md) |
| EV-03 | `Sprint2-Integrated-20261201-174146.txt`, `Sprint2-Integration-Final-20261201-174529(1).txt` | 318/318 sau tích hợp, 28 suites; bản đầu dừng trước integration, lần sau PASS | [V2.7](verification/integrated-v2.7/README.md) |
| EV-04 | `Phong-Sprint2-20261202-231845-096.txt`, `Phong-Sprint2-R3-20261202-235647-615.txt` | 21/21 Jest web; Compose/HTTP smoke; R3 Playwright 4 nhóm PASS sau sửa locator | [R3](verification/frontend-sprint2.md) |
| EV-05 | CI PR #7/#10/#11; PR #19 | Ảnh PR pass/fail lịch sử; CI full stack merge #19 | [CI](continuous-integration/README.md) |
| EV-06 | `BrewLite-Production-Evidence (1).zip` | 7 ảnh + 1 bản SQL tổng hợp, 06-Test-Logs trống; CI #28, CD #1 deploy skipped, Render Live, Vercel Ready, DB và đơn hàng | [Production](verification/production-20261204/README.md) |
| EV-07 | `Phase6C-R2-Trial-20261130-082401-767.zip` | npm audit backend ở mốc thử nghiệm cũ; không đại diện audit toàn main hiện tại | [Security audit](security-audit.md) |
| EV-08 | CD #3, main 0b71498, hai ảnh GitHub Actions | Gate/image/deploy PASS; smoke HTTPS/API/browser chỉ đọc PASS; trigger thủ công | [PROD-09/10](verification/production-20261204/cd-production.md) |
| EV-09 | Final 1A–1G, 04/12/2026 | p95, audit, clean clone, E2E, mobile/PWA local, CD #6 tự động và DB external blocked; giới hạn nêu rõ | [Final 1](verification/final-20261204/README.md) |

Không cộng 51 test Sprint 1 hoặc các lần regression lặp lại vào 318 test Sprint 2. 318 backend + 21 web = 339 test local tại các mốc tương ứng, thêm một kịch bản browser smoke chia bốn nhóm. Không gọi đây là 339 test production.

## Quy tắc cập nhật

Mỗi log mới ghi thời điểm, môi trường, SHA, lệnh, kết quả/exit code và phạm vi test; lưu bản đã loại bí mật. CD #3 có ảnh tổng quan và từng bước PASS; còn thiếu raw log deploy/smoke và digest. Chỉ tạo release sau nghiệm thu theo [bảng đối chiếu](assignment-conformance.md). Không xóa bản minh chứng cũ khi có bản mới.

## EV-10 — Final 2A/2B và nghiệm thu bổ sung

[Final follow-up](verification/final-20261204-followup/README.md): main f473c2f, 348 test CI PASS, Compose/E2E, CD/smoke và digest, Project Board, branch protection, Vercel ignored build, DB negative connection. Raw log gốc lưu riêng, trích log và ảnh đã cắt trong repo. Credential chưa đổi; release/demo chưa xác nhận.

## EV-11 — CI #47 / CD #10

[Ứng viên phát hành sau PR #28](verification/final-20261204-release-candidate/README.md): main `8d3ff13`, 348/348, Compose/HTTP, E2E, gate/registry/deploy và production smoke PASS. Có digest mới; raw log lưu riêng. Không gán kết quả cho commit khác.
