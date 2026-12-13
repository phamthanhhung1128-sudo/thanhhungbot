# 🌸 Study Mate — web học tập giao diện pastel

Một trang học tập **chạy hoàn toàn phía trình duyệt**, không build, không backend, không tài khoản. Giao diện lấy cảm hứng từ các landing page anime pastel: nền hồng – kem, bo góc lớn, nút dạng viên thuốc, banner lớn có minh họa riêng và các thẻ gợi ý có thể ẩn.

Toàn bộ chữ trong giao diện là **tiếng Việt**. Trang không tải font, CDN hay ảnh từ Internet — mọi thứ nằm trong thư mục này nên mở offline vẫn đẹp và đầy đủ.

![Giao diện Study Mate trên máy tính](preview/desktop-hero.webp)

<details>
<summary>📱 Xem giao diện trên điện thoại</summary>

| Trang đầu | Góc học tập | Menu di động |
| --- | --- | --- |
| ![Trang đầu trên điện thoại](preview/mobile-hero.webp) | ![Góc học tập trên điện thoại](preview/mobile-workspace.webp) | ![Menu trên điện thoại](preview/mobile-nav.webp) |

</details>

![Toàn bộ trang trên máy tính](preview/desktop-full.webp)

### Chế độ học bài

Ẩn hero, phần khám phá và footer; thu gọn header; tự bật Pomodoro 25 phút và hiện thanh thoát ở đáy. Trạng thái được lưu vào `localStorage`, thoát nhanh bằng `Esc`.

![Chế độ học bài trên máy tính](preview/desktop-study.webp)

---

## 1. Có gì trong trang?

| Khu vực | Chức năng |
| --- | --- |
| **Hero carousel** | 3 slide chân dung anime (chữ bên trái, ảnh bên phải), tự chuyển sau 8 giây, dừng khi rê chuột / focus / chuyển tab. Có nút ◀ ▶, dải tiến trình, phím ← → và vuốt trên điện thoại |
| **Chủ đề nổi bật** | 2 thẻ chủ đề lớn (Tiếng Anh, Khoa học) + 3 chủ đề mở rộng; bấm thẻ để mở đúng bộ flashcard |
| **Tìm kiếm** | Tìm theo từ, nghĩa, câu ví dụ hoặc tên chủ đề; kết quả bấm được để nhảy thẳng tới thẻ tương ứng. 5 từ khoá gần nhất được lưu lại |
| **Mục tiêu hôm nay** | Vòng tròn tiến độ = 50% việc đã xong + 50% phút tập trung (mục tiêu 3 việc và 25 phút) |
| **Thẻ gợi ý** | Hai linh vật Pomodoro / Ghi chú và danh sách bạn học, mỗi thẻ có nút × để ẩn |
| **Pomodoro** | 25 phút tập trung / 5 phút nghỉ, đếm ngược trên tab, chuông Web Audio khi hết giờ, tự chuyển sang chế độ nghỉ và ghi nhận phiên |
| **Việc hôm nay** | Thêm, đánh dấu xong, xoá từng việc, dọn việc đã xong, thanh tiến độ và gợi ý số việc còn lại |
| **Flashcard nhanh** | Lật thẻ 3D, chuyển thẻ, đánh dấu “Đã nhớ”; 30 thẻ Tiếng Anh + 15 thẻ Khoa học |
| **Ghi chú nhanh** | Tự lưu sau 0,5 giây, đếm ký tự, xoá có xác nhận |
| **Tiến độ tuần** | Biểu đồ 7 ngày theo số phút tập trung, tổng tuần và chuỗi ngày liên tiếp |
| **Hồ sơ** | Nhập tên hiển thị (không mật khẩu). Trên điện thoại vào **menu ☰ → Hồ sơ & tên hiển thị** |
| **Chế độ học bài** | Công tắc lớn kiểu iOS trong thẻ “Chế độ học bài”: ẩn hero, phần khám phá và footer, thu gọn header, tự bật Pomodoro 25 phút và hiện thanh “Đang trong chế độ học bài” ở đáy. Trạng thái được lưu lại; `Esc` hoặc nút **Tắt** để thoát |

---

## 2. Chạy thử

Không cần cài đặt gì:

```bash
# Cách 1: mở trực tiếp
open anime-study/index.html            # macOS
xdg-open anime-study/index.html        # Linux
start anime-study\index.html           # Windows

# Cách 2: chạy server tĩnh từ thư mục gốc repo (khuyến nghị)
python3 -m http.server 4180
# rồi mở http://localhost:4180/anime-study/
```

> Nên chạy server từ **thư mục gốc repo** để các liên kết `../flashcard-suite/…` ở chân trang hoạt động. Nếu chỉ serve riêng thư mục `anime-study/`, các liên kết đó sẽ không mở được (dù mở file trực tiếp vẫn bình thường).

Trang dùng `localStorage`, nên nếu mở bằng `file://` hãy dùng một trình duyệt cho phép lưu dữ liệu cho origin `file://` (Chrome, Firefox, Edge đều chạy bình thường).

---

## 3. Cấu trúc thư mục

```text
anime-study/
├── README.md                  # Tài liệu này
├── index.html                 # Toàn bộ markup
├── style.css                  # Design token + layout + responsive
├── script.js                  # Toàn bộ tương tác, không dependency
├── assets/
│   ├── character-pink.webp    # Ảnh nhân vật hero 1 + avatar (74 KB)
│   ├── character-brunette.webp# Ảnh nhân vật hero 2 + avatar (97 KB)
│   ├── character-silver.webp  # Ảnh nhân vật hero 3 + avatar (113 KB)
│   ├── study-mode-capy.webp   # Linh vật capybara của công tắc học bài (6.5 KB)
│   ├── topic-english.webp     # Thẻ chủ đề Tiếng Anh (101 KB)
│   ├── topic-science.webp     # Thẻ chủ đề Khoa học (141 KB)
│   ├── mascot-timer.webp      # Linh vật Pomodoro (34 KB)
│   ├── mascot-notes.webp      # Linh vật ghi chú (27 KB)
│   └── *.png                  # Bản gốc độ phân giải cao của các ảnh trên
└── preview/                   # Ảnh chụp QA (webp, nhẹ để xem nhanh)
    ├── desktop-hero.webp
    ├── desktop-full.webp
    ├── desktop-study.webp
    ├── mobile-hero.webp
    ├── mobile-workspace.webp
    └── mobile-nav.webp
```

Ba ảnh nhân vật (`character-*`) và ảnh capybara (`study-mode-capy`) do **người dùng cung cấp**; các ảnh bìa chủ đề và linh vật còn lại được tạo riêng cho dự án. Bản `.webp` dùng để hiển thị, bản `.png` giữ lại làm nguồn chỉnh sửa.

> ⚠️ Nếu đưa trang lên mạng công khai, bạn nên kiểm tra quyền sử dụng và ghi nguồn tác giả cho các ảnh nhân vật do mình cung cấp — một trong các ảnh có watermark của tác giả.

---

## 4. Dữ liệu lưu trên máy

Một object duy nhất trong `localStorage`, khoá `study-mate:v1`:

```json
{
  "version": 1,
  "profile": { "name": "Minh Anh" },
  "tasks": [{ "id": "seed-1", "text": "Ôn 10 từ vựng", "done": false }],
  "notes": "Quang hợp tạo ra oxy…",
  "activeDeck": "english",
  "decks": {
    "english": { "known": [0, 4, 7], "index": 8 },
    "science": { "known": [], "index": 0 }
  },
  "searches": ["quang hợp", "từ vựng"],
  "timer": {
    "mode": "focus",
    "minutesByDay": { "2026-12-13": 25 },
    "sessionsByDay": { "2026-12-13": 1 }
  }
}
```

- Mọi thay đổi được ghi ngay sau thao tác; ghi chú ghi sau 0,5 giây và khi rời trang.
- Dữ liệu không rời khỏi trình duyệt, không có mã nào gửi request ra ngoài.
- Muốn đặt lại: mở DevTools → Application → Local Storage → xoá `study-mate:v1`.

---

## 5. Bộ flashcard

| Bộ | Số thẻ | Nội dung |
| --- | --- | --- |
| `english` | 30 | Từ vựng thông dụng, nghĩa tiếng Việt và câu ví dụ |
| `science` | 15 | Câu hỏi “là gì?” về quang hợp, trọng lực, tế bào, quỹ đạo… |

Thẻ được lật bằng cách bấm hoặc nhấn `Enter` / `Space`. Nút **Đã nhớ** lưu thẻ vào bộ đã nhớ của từng deck và tự chuyển sang thẻ kế tiếp. Nút **Flashcard Studio →** mở web flashcard đầy đủ ở [`../flashcard-suite/web-flashcard/index.html`](../flashcard-suite/web-flashcard/index.html) với 3 chế độ học, quản lý bộ thẻ và xuất/nhập JSON.

---

## 6. Responsive & trợ năng

- Breakpoint: **1080 px** (khám phá về 2 cột), **900 px** (menu hamburger), **760 px** (một cột), **420 px**, **360 px** (ẩn nút CTA đầu trang, gọn thẻ chủ đề).
- Đã kiểm tra không tràn ngang ở **1440, 1180, 1024, 900, 768, 640, 430, 390, 360, 320 px**.
- Skip link, `aria-label`, `aria-live` cho toast và kết quả tìm kiếm, `role="tab"` cho dải slide, `aria-expanded` cho menu và nút mở rộng, focus-visible rõ ràng.
- Carousel hỗ trợ bàn phím, có nút bấm thật; toàn bộ điều khiển đều dùng `<button>`.
- Tôn trọng `prefers-reduced-motion`: tắt tự chuyển slide và giảm animation.

---

## 7. Kiểm thử đã chạy

Kịch bản Puppeteer + Chromium headless (chỉ dùng trong lúc phát triển, không nằm trong repo):

| Nhóm kiểm tra | Kết quả |
| --- | --- |
| Tải trang, tài nguyên, `console`/`pageerror` | Không lỗi, không request thất bại |
| Carousel: nút, dấu trang, phím, trạng thái sáng/tối | Đạt |
| Tìm kiếm: có kết quả, không kết quả, chip gần đây, mở đúng thẻ | Đạt |
| Pomodoro: chạy, tạm dừng, đặt lại, hết giờ, ghi phiên, chuyển chế độ nghỉ | Đạt (mô phỏng tua 25 phút) |
| Việc cần làm: thêm, xong, xoá, dọn việc đã xong, thanh tiến độ, mục tiêu | Đạt |
| Flashcard: lật, chuyển, đã nhớ, đổi deck, ghi nhớ deck đang mở | Đạt |
| Ghi chú: tự lưu, đếm ký tự, xoá | Đạt |
| Hồ sơ: lưu tên, đồng bộ lời chào, đóng bằng Esc/backdrop | Đạt |
| Tải lại trang: việc, ghi chú, tên, deck, thẻ đã nhớ, phút tập trung | Đạt |
| Chế độ học bài: bật/tắt, ẩn khu vực, tự chạy Pomodoro, thanh thoát, giữ trạng thái sau reload, `Esc` | Đạt |
| Tràn ngang 10 kích thước màn hình | Không tràn |

> Ghi chú QA: máy chụp headless trong sandbox không có font emoji nên ảnh chụp hiển thị emoji thành ô vuông. Đây là hạn chế của môi trường chụp, không phải lỗi giao diện; trình duyệt bình thường hiển thị đầy đủ.

---

## 8. Phạm vi & hướng mở rộng

- Không có backend, không đồng bộ giữa các thiết bị — dữ liệu thuộc về từng trình duyệt.
- Ba chủ đề mở rộng (Toán 12, Ngữ văn, Lịch sử) hiện là gợi ý tìm kiếm; muốn thêm bộ thẻ chỉ cần bổ sung object vào `DECKS` trong `script.js` và một thẻ chủ đề trong `index.html`.
- Ảnh nhân vật nằm trong `assets/character-*.webp`; muốn đổi ảnh khác chỉ cần giữ nguyên tên file.
- Có thể thay ảnh trong `assets/` bằng minh họa khác, giữ nguyên tên file là giao diện tự cập nhật.
