# Minh chứng bổ sung — 04/12/2026

Mốc main `f473c2fad9c15b93f2b18c5274cfbb67a31454ee` (PR #27). Tổng hợp từ ảnh và raw log do nhóm cung cấp, không phải lần chạy mới. [CD run](https://github.com/vophong8989/brewlite/actions/runs/47302224481).

- CI: 310/310 API (28 suites), 17/17 integration PostgreSQL, 21/21 web; tổng 348/348. Compose/HTTP smoke và E2E PASS riêng. [Trích log CI](CI-Excerpt.txt).
- CD: gate, GHCR image, Render deploy và production HTTP/browser smoke PASS. [Trích log CD](CD-Excerpt.txt). Digest `sha256:88be3af89a724211347fdcddf91ce4f79fe3cefcf2440cff99a57dc1fce80917`.
- Project Board công khai, tổng hợp tiến độ ở giai đoạn cuối: [ảnh](GitHub-Project-Board.png). [Board](https://github.com/users/vophong8989/projects/1/views/1).
- [Branch protection](Branch-Protection.png): review, required check `ci`, up-to-date branch.
- [Vercel Ignored Build Step](Vercel-Ignored-Build.png): Don't build anything, `exit 0`; CD chịu trách nhiệm triển khai.
- [DB external blocked](DB-external-blocked.png) và [negative connection](DB-Negative-Connection.png): remote host đóng kết nối từ ngoài; không phải psql authentication test. Health HTTP 200, DB up; products HTTP 200 với 9 món (7 còn hàng, 2 hết hàng); menu HTTP 200 theo log PowerShell trước đó ngày 04/12. Không phải hậu kiểm sau rotation vì chưa rotation.
- Credential từng lộ chưa đổi theo quyết định hiện tại; rủi ro còn mở, khuyến nghị thu hồi/đổi. Không công bố secret. PWA production, quyền GV, xác nhận review/retro, video và tag/release còn chưa xác nhận.

Raw log đầy đủ giữ riêng trong gói nguồn của nhóm; repo chỉ đưa trích kết quả đã chọn lọc và ảnh đã cắt. Các minh chứng mốc cũ vẫn là lịch sử, không thay thế hay cộng dồn số test.
