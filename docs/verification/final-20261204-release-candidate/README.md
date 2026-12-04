# Minh chứng ứng viên phát hành — sau PR #28

Ngày 04/12/2026. Commit main đã kiểm thử: `8d3ff1344cd2fc365979066ddcb8d3cd2c7407d3`. CI #47, Secret Scan #47, [CD #10](https://github.com/vophong8989/brewlite/actions/runs/47320009118). Tổng hợp từ hai archive log Actions do nhóm cung cấp; không phải lần chạy kiểm thử mới.

| Hạng mục | Kết quả |
|---|---|
| API unit/regression | 310/310, 28 suites |
| PostgreSQL integration | 17/17 |
| Web Jest | 21/21, 2 suites |
| Tổng test tự động có số đếm | 348/348, không cộng lại lịch sử |
| Compose + HTTP smoke | PASS |
| Playwright E2E R3 | 4 nhóm PASS, E2E SMOKE PASS |
| CD | Gate, image, deploy PASS |
| Production | Render đúng SHA; HTTPS/health/catalog/CORS, HTTP smoke, browser menu PASS |

GHCR image repository: `ghcr.io/vophong8989/brewlite-api`. Image tag theo commit đã ghi trên. Digest:

`sha256:79414524be8342c7a4d047b7275a0c5ae62fedfe7cb401021e5c235123e39ef2`

Nguồn log gốc: `logs_127964062892.zip` (CI), `logs_127965600280.zip` (CD); nhóm lưu riêng. [Trích kết quả](Run-Excerpt.txt). Không công bố toàn bộ môi trường hoặc giá trị secret. Cảnh báo npm tại lần cài: API 1 low + 11 moderate, web 18 moderate; không phải scan image.

[Minh chứng DB external blocked và negative connection trước đó](../final-20261204-followup/README.md) vẫn thuộc mốc cũ; không phải hậu kiểm rotation. Credential từng lộ chưa đổi, rủi ro còn mở. Đề xuất review/retro, quyền giảng viên, video và tag/release cần xác nhận thực tế. SHA trên là mốc nghiệm thu kỹ thuật, không phải SHA tag tương lai; sau PR tài liệu cuối phải kiểm tra CI/CD của main trước khi phát hành.
