# 🎵 Thư mục nhạc

Đây là **nguồn nhạc duy nhất** cho cả Discord Bot và website Focus Studio.

## Thêm nhạc

1. Thả file `.mp3` (hoặc định dạng trong `MUSIC_EXTENSIONS`) vào thư mục này.
2. Có thể tạo thư mục con tuỳ ý — bot quét đệ quy.
3. Quay lại Discord chạy `/play` hoặc `hplay`; trên web bấm nút **quét lại** ở thẻ “Nhạc học tập”.

## Đặt tên file

Bot đọc tag ID3 trước, nếu không có sẽ đoán từ tên file:

```
Nghệ sĩ - Tên bài.mp3      →  artist: Nghệ sĩ, title: Tên bài
Chỉ có tên bài.mp3          →  artist: Khuyết danh
```

Ví dụ:

```
music/
├── Lo-fi Focus - Mưa Đêm Sài Gòn.mp3
├── Piano Chill - Học Bài.mp3
└── Thư viện/
    └── Ambient - Sáng Sớm Tĩnh Lặng.mp3
```

## File demo

8 file có sẵn được tạo bằng `npm run make:samples` (nhạc nền tổng hợp, 32 giây/bài).
Bạn có thể xoá thoải mái và thay bằng nhạc của mình — nhớ giữ ít nhất một file `.mp3`
để menu Discord có dữ liệu hiển thị.

> Chỉ sử dụng nhạc bạn có quyền phát. File nhạc không được commit lên Git nếu
> bạn không muốn chia sẻ bản quyền.
