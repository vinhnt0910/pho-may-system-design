# Phở Mây: học system design qua truyện

Web tĩnh, không cần build. Mở `index.html` trực tiếp, hoặc `python3 -m http.server`.

- `js/chapters.js` (chương 1–9), `js/chapters-2.js` (10–15), `js/chapters-3.js` (16–19): truyện, bảng đối chiếu, trade-off, code
- `js/reading.js`: nguồn đọc thêm của từng chương
- `js/quiz.js`: ba câu mỗi chương, đáp án đúng viết đầu tiên, web tự trộn vị trí
- `js/sims.js`, `js/sims-2.js`, `js/sims-3.js`: mô phỏng của từng chương, cùng thứ tự với các chương
- `js/app.js`: tranh trang chủ, điều hướng, quiz, vòng lặp mô phỏng

Thêm chương: thêm một object vào `CHAPTERS` và một object vào `SIMS`, ba câu vào `QUIZ`, nguồn đọc vào `READING`.

## Đưa lên GitHub Pages

Workflow: `.github/workflows/pages.yml`, chạy mỗi khi push vào `main`.

1. Settings → Pages → Source: chọn **GitHub Actions**. Repo private cần GitHub Pro trở lên, tài khoản Free phải chuyển repo sang public.
2. Push vào `main`, hoặc chạy tay workflow ở tab Actions.
3. Trang nằm ở `https://vinhnt0910.github.io/pho-may-system-design/`.

Kiểm tra trước khi push: `node check.js`
