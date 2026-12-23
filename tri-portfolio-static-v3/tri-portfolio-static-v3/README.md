# TRÍ // DEV — Static Portfolio & Blog (HTML/CSS/JS)

Phiên bản web tĩnh dựng lại từ dự án `tri-portfolio-storybook-main`, tích hợp sẵn màn hình **Intro Loading Screen (thang máy & cáp kéo)** theo phong cách **Modern Tactical HUD / Industrial**, kèm công cụ **tự động cập nhật danh sách Blog** chỉ bằng 1 lần bấm.

## Cách chạy nhanh
1. Giải nén file zip này ra một thư mục.
2. **Bấm đúp trực tiếp vào file `index.html`** để mở bằng Chrome / Edge / Firefox — không cần cài Node.js, npm hay chạy lệnh gì cả.
3. Để xem lại hiệu ứng Intro bất cứ lúc nào: kéo xuống cuối mục **04 Contact** và bấm nút **`↻ REPLAY INTRO`** (hoặc chạy `sessionStorage.removeItem('tri_intro_seen_v1'); location.reload();` trong DevTools Console).

## Thêm bài viết Blog tự động (không phải sửa `blog.html` tay)
1. **Thả thêm file `.html`** vào thư mục `posts/` (có thể nhân bản `posts/_template.html`, hoặc thả bất kỳ file `.html` nào miễn có tiêu đề và nội dung).
2. **Chạy cập nhật danh sách:**
   - **Windows:** bấm đúp **`cap-nhat-blog.bat`** (cần có Python 3).
   - **macOS / Linux:** chạy `./cap-nhat-blog.sh` hoặc `python3 build_blog.py`.
3. `build_blog.py` sẽ tự đọc **tiêu đề** (`<h1>` → `og:title` → `<title>`), **caption** (`<meta name="description">` → `og:description` → `.hud-article-excerpt` → đoạn `<p>` đầu tiên), **tag** (`<meta name="post:tag">` → `.hud-badge` → mặc định `BÀI VIẾT`) và **ngày đăng** (`<meta name="post:date">` → `<time datetime>` → nhãn ngày trong bài → ngày sửa file), sắp xếp bài mới lên đầu rồi ghi thẳng HTML vào `blog.html`.
4. Nếu bạn thả một file `.html` thuần chưa có giao diện HUD và muốn tự động bọc khung giao diện giống các bài mẫu, chạy:
   ```sh
   python build_blog.py --wrap
   ```
   *(Các file bắt đầu bằng dấu `_` như `_template.html` sẽ luôn được bỏ qua.)*

> Vì lý do bảo mật, trình duyệt không tự quét danh sách file trong thư mục cục bộ (`file://`) hay trên hầu hết static host khi không có script chỉ mục. Chạy `cap-nhat-blog.bat` (1 giây) giúp `blog.html` chứa HTML thật: bấm đúp mở trực tiếp được ngay và giữ nguyên chuẩn SEO khi đưa lên mạng.

## Cấu trúc thư mục
```
tri-portfolio-static-v3/
├── index.html                  # Trang chủ (Intro + 01 Home, 02 Profile, 03 Projects, 04 Contact)
├── blog.html                   # Trang danh sách Blog (tự động cập nhật giữa BLOG_POSTS:START/END)
├── build_blog.py               # Script Python 3 thuần tự đọc metadata từ posts/*.html
├── cap-nhat-blog.bat           # Nút bấm 1 lần cho Windows
├── cap-nhat-blog.sh            # Script 1 lần cho macOS / Linux
├── posts/                      # Thả bài viết .html vào đây
│   ├── _template.html          # Mẫu bài viết (dấu "_" để tự bỏ qua khi quét)
│   ├── xin-chao.html
│   └── gon-va-sac.html
├── assets/
│   ├── css/
│   │   ├── tokens.css          # Biến màu sắc (#0e0e10, #ffd800, #f4f4f1...), font & reset
│   │   ├── hud.css             # Giao diện Topbar, Side Rail, 4 section, Showcase, Contact, Blog
│   │   └── intro.css           # Giao diện & hiệu ứng Intro Loading Screen
│   ├── js/
│   │   ├── data.js             # Dữ liệu dự án (PROJECTS), email, cấu hình thời gian Intro
│   │   ├── intro.js            # Logic Intro (0→100%, thang máy, pop & kéo màn, Esc, sessionStorage)
│   │   ├── showcase.js         # Logic chuyển đổi dự án, phím ←/→, parallax chuột
│   │   └── main.js             # Scroll spy đổi màu sáng/tối Topbar & Rail, Copy Email, Replay Intro
│   └── img/
│       └── favicon.svg         # Logo chữ T vát góc màu vàng
└── README.md                   # Hướng dẫn này
```

## Chỉnh sửa nội dung khác
- **Đổi / thêm dự án hoặc email:** mở `assets/js/data.js`, sửa mảng `projects` hoặc `ownerEmail`.
- **Đổi tốc độ Intro:** mở `assets/js/data.js`, chỉnh các thông số trong `introConfig` (`durationMs`, `pauseBeforePopMs`, `popDurationMs`, `exitDurationMs`).
- **Đổi thông tin cá nhân / hồ sơ / link GitHub & LinkedIn:** mở `index.html`, sửa ở mục `01 — Home`, `02 — Profile` và `04 — Contact`.

## Deploy miễn phí (tuỳ chọn)
Vì toàn bộ chỉ là HTML/CSS/JS tĩnh, bạn có thể kéo-thả thẳng thư mục này lên **GitHub Pages**, **Cloudflare Pages** hoặc **Netlify** sau khi chạy `cap-nhat-blog.bat` (hoặc cấu hình GitHub Actions chạy `python build_blog.py` mỗi lần push).
