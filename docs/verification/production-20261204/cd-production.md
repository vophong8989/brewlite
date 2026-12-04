# Bổ sung nghiệm thu CD production — 04/12/2026

Nguồn: hai ảnh chụp GitHub Actions do Phong cung cấp khoảng 02:36–02:39 GMT+7. Đây là bản tổng hợp từ ảnh, không phải lần chạy mới hay log raw.

- [Run CD #3, latest attempt #6](https://github.com/vophong8989/brewlite/actions/runs/47181544437): Success, 4m11s, `workflow_dispatch`, main `0b71498ed431673a410ff5dfd9cefd1cbbe954cb`.
- [Job deploy](https://github.com/vophong8989/brewlite/actions/runs/47181544437/job/144538388167): Success, 2m51s.
- Image tag: `ghcr.io/vophong8989/brewlite-api:sha-<commit-sha>`. Digest chưa trích xuất.
- Vercel CLI 68.5.0 đã được kiểm tra chạy trên máy Phong; pipeline nhận phiên bản từ variable. Cần giữ raw log phiên bản để đối chiếu cấu hình chạy.

| ID | Job / bước | Kết quả từ ảnh |
|---|---|---|
| PROD-09 | gate | PASS, 8s |
| PROD-09 | image | PASS, 59s |
| PROD-10 | Validate production configuration | PASS, 5s |
| PROD-10 | Prepare Vercel production build | PASS, 26s |
| PROD-10 | Deploy exact Git commit to Render and verify API | PASS, 55s |
| PROD-10 | Publish prebuilt frontend to Vercel | PASS, 11s |
| PROD-10 | Production HTTPS and browser smoke (read only) | PASS, 55s |
| PROD-10 | Recovery instructions | Skipped (chỉ chạy khi failure) |

Đối chiếu mã [CD](../../../.github/workflows/cd.yml), [Render](../../../scripts/cd/render-deploy.sh), [HTTP smoke](../../../scripts/cd/production-smoke.sh), [browser smoke](../../../scripts/cd/browser-smoke.cjs): gate kiểm tra CI và Secret Scan đúng SHA; Render xác minh live và commit.id; HTTP smoke kiểm tra health DB, catalog không rỗng, CORS origin hợp lệ và từ chối origin ngoài; Chromium 375 px tải menu qua API đúng origin và kiểm tra không tràn ngang. Các bước có dấu tích xanh; chưa trích raw log từng assertion. Không ghi nhận test ghi dữ liệu, rollback, p95 hoặc toàn bộ RBAC production từ lần smoke chỉ đọc này.

Lần chạy quan sát kích hoạt thủ công; workflow có trigger `workflow_run` cho CI pass trên main, chưa có minh chứng riêng lần chạy tự kích hoạt. Một warning chưa mở chi tiết. Cần bổ sung log đã lọc secret, digest image, Render deploy ID, Vercel deployment URL, ảnh menu và access control DB; giữ nguyên PROD-01..08 là lịch sử bootstrap. Không đánh dấu DB private hoặc credential an toàn chỉ vì CD PASS. Release cuối phải xác minh lại SHA sau merge tài liệu.
