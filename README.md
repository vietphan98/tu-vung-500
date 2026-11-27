# 500 từ tiếng Anh

App web học 500 từ tiếng Anh thông dụng nhất, dùng để giao tiếp cơ bản hằng ngày. Giao diện tiếng Việt, học trong 30 ngày.

Mở file `index.html` bằng trình duyệt, hoặc triển khai thư mục này lên GitHub Pages. Không cần cài đặt, không cần máy chủ (dữ liệu nằm trong `words.js`).

## Cách học

1. Vào mục **Hôm nay**, chọn ngày bắt đầu. Lịch và tiến độ được lưu trên máy (localStorage).
2. Mỗi ngày học khoảng 16–17 từ mới, chia theo chủ đề.
3. Hệ thống tự đưa từ ra ôn lại sau 1 ngày, 3 ngày, 7 ngày và 14 ngày. Ngày 7, 14, 21, 28 là ngày ôn cả tuần.
4. Dùng **Thẻ học** (lật thẻ, chọn Đã nhớ / Chưa nhớ) và **Kiểm tra** (chọn nghĩa đúng hoặc nghe rồi chọn từ).
5. Mỗi từ có phiên âm IPA (giọng Mỹ), nghĩa tiếng Việt, 1–2 câu ví dụ và nút nghe (Web Speech API, giọng `en-US`, chỉnh được chậm / vừa / nhanh).

## 23 chủ đề (đúng 500 từ, không trùng)

| Chủ đề | Số từ |
|---|---|
| Chào hỏi | 16 |
| Gia đình | 26 |
| Số đếm & thời gian | 41 |
| Ăn uống | 32 |
| Mua sắm | 24 |
| Đi lại & hỏi đường | 28 |
| Công việc | 24 |
| Nhà cửa | 26 |
| Cảm xúc | 21 |
| Động từ thông dụng | 40 |
| Tính từ thông dụng | 32 |
| Sức khoẻ cơ bản | 20 |
| Thời tiết | 14 |
| Cơ thể | 18 |
| Quần áo | 12 |
| Màu sắc | 10 |
| Địa điểm | 14 |
| Học tập | 14 |
| Liên lạc & công nghệ | 14 |
| Giải trí | 12 |
| Thiên nhiên | 9 |
| Đại từ, giới từ & từ nối | 40 |
| Từ hỏi & trợ động từ | 13 |

## File

- `index.html`, `styles.css`, `app.js`: giao diện và logic
- `words.js`: dữ liệu 500 từ

Nút nghe phát file MP3 có sẵn (giọng en-US-AriaNeural), chỉnh được chậm / vừa / nhanh. Nên dùng Chrome, Edge hoặc Safari.
