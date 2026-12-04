# ADR-004: Nền tảng triển khai

**Trạng thái:** Chấp nhận (có điều kiện kiểm chứng ở tuần 3)  
**Ngày:** 18/11/2026

## Bối cảnh
D2/D3 chốt hạ tầng miễn phí; cần phân tách deploy web và API, bảo vệ database.

## Quyết định
Web deploy Vercel qua Git integration; API đóng Docker image, push GHCR tag semver + commit SHA; GitHub Actions gọi Render Deploy Hook. Render Postgres qua Internal URL, không bật External access. Neon free dự phòng. **Chưa kiểm chứng** Render free có chạy trực tiếp GHCR image: thử tuần 3; nếu không, Render build từ Git và GHCR chỉ lưu image tag.

## Hệ quả và trade-off
Ưu: chi phí thấp, phân ranh giới rõ. Nhược: cold start, DB free hết hạn, giới hạn tích hợp GHCR chưa xác nhận; smoke test cần retry và có rollback-guide.

## Phương án đã cân nhắc
VPS/Kubernetes: tăng chi phí/vận hành, ngoài phạm vi. Chỉ Git build không GHCR: phương án dự phòng nếu Render free không hỗ trợ image.

## Liên quan
D2, D3; NFR-02, NFR-03, NFR-05, NFR-06; ARCH-WEB, ARCH-API, ARCH-DB, ARCH-CI, ARCH-REG.

## Bổ sung quyết định triển khai (03/12/2026)

Sau PR #19, chọn Render Git-backed Docker build từ SHA đã qua CI và Secret Scan bằng Render API `commitId`, không sử dụng deploy hook trỏ latest. GHCR lưu image theo SHA để phân phối, không khẳng định Render sử dụng image này. Tag semver sẽ tạo khi release được nghiệm thu. Vercel dùng CLI build/deploy prebuilt cùng SHA, không dùng Git auto-deploy. Lý do: tránh provider tự triển khai trước CI, đơn giản hóa quyền registry private trên gói miễn phí. CD mặc định tắt deploy cloud đến khi hoàn tất provisioning. Cần đối chiếu Deploy-01 (PR #13) với nền tảng thực tế sau triển khai. [Hướng dẫn triển khai](../../deployment.md), [rollback](../../rollback-guide.md). Ngày 04/12/2026: [CD #3](../../verification/production-20261204/cd-production.md) PASS deploy và smoke tại SHA 0b71498, kích hoạt thủ công. [Deploy-01](../../diagrams/deployment-production.md) cập nhật kiến trúc thực tế. CD #6 tự động PASS trên c343606; dashboard external traffic not allowed. Hậu kiểm DB, rollback và tag semver còn mở. [Final 1](../../verification/final-20261204/README.md).
