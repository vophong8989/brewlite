# Minh chứng CI — ISS-09

Ảnh do Phong cung cấp, đã merge PR #11 tại mốc 7ffacb7. Giữ nguyên ảnh gốc.

- [CI pass](pr-ci-pass.png): PR #7, CI và Secret Scan xanh; vẫn cần review theo thiết lập bảo vệ nhánh.
- [CI fail](pr-ci-fail.png): PR #10 thử nghiệm, CI đỏ (Required), Secret Scan xanh; review cũng chưa đạt. Không bypass/merge PR đỏ.

Hai ảnh minh chứng CI có thể báo pass/fail và PR chịu kiểm soát. Pipeline tại mốc này còn bỏ qua API khi chưa có package, vì vậy không chứng minh build/test toàn backend. Chờ run đầy đủ khi tích hợp và minh chứng CD/deployment riêng.

[PR #7](https://github.com/vophong8989/brewlite/pull/7) · [PR #10](https://github.com/vophong8989/brewlite/pull/10) · [PR #11](https://github.com/vophong8989/brewlite/pull/11)
