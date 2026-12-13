# 🎧 ThanhHung Bot · Discord Music + Focus Studio

Một dự án **Full-stack Node.js** gồm hai phần chạy song song trên cùng một tiến trình:

1. **Discord Bot** phát nhạc từ thư viện MP3 nội bộ — hỗ trợ cả **Slash Command** (`/play`) và **Prefix Command** (`hplay`), menu chọn nhạc bằng dropdown có phân trang, nút điều khiển, chế độ lặp và tự rời kênh khi hết nhạc.
2. **Website học tập “Focus Studio”** (Express + Tailwind + JS thuần) — Pomodoro, to-do list, ghi chú nhanh và trình phát nhạc dùng chung thư mục `./music` với bot.

> 🆕 **Bộ dự án bổ sung độc lập:** thư mục [`flashcard-suite/`](flashcard-suite/README.md) chứa một **bot Discord MP3 riêng** (menu chọn bài 25 option/trang, hàng đợi, 5 phút tự rời kênh) và **web học flashcard** 3 chế độ, chạy offline với localStorage. Xem hướng dẫn chi tiết tại [`flashcard-suite/README.md`](flashcard-suite/README.md).

> 🌸 **Giao diện học tập mới:** thư mục [`anime-study/`](anime-study/README.md) là một landing page + góc học tập phong cách pastel anime, chạy offline hoàn toàn: carousel minh họa, Pomodoro, việc cần làm, 45 flashcard, ghi chú và biểu đồ tuần. Ảnh nhân vật lấy từ tệp người dùng cung cấp, phần minh họa khác được tạo riêng; không dùng font/CDN bên ngoài. Xem [`anime-study/README.md`](anime-study/README.md).

![Giao diện Focus Studio trên máy tính](docs/preview-desktop.png)

<details>
<summary>📱 Xem giao diện trên điện thoại</summary>

![Giao diện Focus Studio trên điện thoại](docs/preview-mobile.png)

</details>

---

## ✨ Tính năng

### Discord Bot

| Tính năng | Chi tiết |
| --- | --- |
| Slash + Prefix | `/play` và `hplay` dùng chung một logic. Hỗ trợ `hplay`, `h play`, `hp`, `hhelp`… |
| Menu chọn nhạc | Embed tối giản + **StringSelectMenu** liệt kê toàn bộ file trong `./music` |
| Phân trang | Thư viện > 25 bài sẽ tự chia trang, kèm nút ◀️ ▶️ |
| Điều khiển | `⏯️ Tạm dừng/Tiếp tục`, `⏭️ Bài tiếp`, `🔁 Lặp lại`, `⏹️ Dừng & rời kênh` |
| Chế độ lặp | Tắt → lặp một bài → lặp cả danh sách |
| Thông tin | Tên bài, nghệ sĩ, thời lượng, người yêu cầu, trạng thái, hàng đợi, tiến trình |
| Xử lý lỗi | Chưa vào voice, thiếu quyền, thư viện trống, file lỗi, thiếu ffmpeg, mất kết nối |
| Tự động dọn dẹp | Rời kênh sau 60 giây khi hết nhạc, rời kênh khi phòng thoại trống |
| Help UI | `/help` chia danh mục bằng Embed + dropdown & nút chuyển mục nhanh |

### Website Focus Studio

- **Pomodoro**: 25/5 mặc định, tùy chỉnh thời lượng, nghỉ dài sau N phiên, tự chuyển phiên, âm thanh báo giờ (Web Audio, không cần file âm thanh), thống kê phiên/phút/chuỗi ngày.
- **To-do list**: thêm, đánh dấu xong, sửa (nháy đúp), xoá, lọc, thanh tiến độ — lưu `localStorage`.
- **Ghi chú nhanh**: tự lưu sau 0.5 giây, đếm từ/ký tự, `Ctrl/⌘ + S` để lưu ngay.
- **Trình phát nhạc**: lấy danh sách từ `/api/music`, tìm kiếm, trộn, lặp, âm lượng, tua nhạc (HTTP Range), MediaSession.
- **Thiết kế**: dark mode phong cách Lo-fi / Focus, responsive, font Sora + Plus Jakarta Sans + JetBrains Mono.

---

## 📁 Cây thư mục

```
thanhhungbot/
├── .env.example                  # Mẫu biến môi trường
├── .gitignore
├── LICENSE
├── README.md
├── package.json
├── tailwind.config.js            # Theme màu, font, animation
├── docs/
│   ├── preview-desktop.png
│   └── preview-mobile.png
├── music/                        # 🎵 Thư viện nhạc dùng chung
│   ├── README.md
│   └── *.mp3                     # 8 bài demo + nhạc của bạn
├── scripts/
│   ├── check-project.js          # npm run check
│   ├── deploy-commands.js        # npm run deploy
│   └── generate-samples.js       # npm run make:samples
└── src/
    ├── index.js                  # 🚀 Chạy bot + web
    ├── config.js                 # Đọc .env, màu sắc, giới hạn
    ├── lib/
    │   ├── library.js            # Quét ./music, đọc ID3, cache
    │   └── logger.js             # Logger màu, có scope
    ├── bot/
    │   ├── index.js              # startBot(): login + kiểm tra cấu hình
    │   ├── client.js             # Intents, nạp lệnh, MusicManager
    │   ├── context.js            # Cầu nối Slash ↔ Prefix
    │   ├── dispatch.js           # Cooldown, log lỗi, phản hồi an toàn
    │   ├── register.js           # Đăng ký slash command
    │   ├── commands/
    │   │   ├── index.js          # Loader + alias
    │   │   ├── _helpers.js       # Kiểm tra voice/quyền
    │   │   ├── play.js           # /play · hplay
    │   │   ├── help.js           # /help · hhelp
    │   │   ├── pause.js
    │   │   ├── resume.js
    │   │   ├── skip.js
    │   │   ├── loop.js
    │   │   ├── stop.js
    │   │   ├── queue.js
    │   │   └── nowplaying.js
    │   ├── events/
    │   │   ├── index.js
    │   │   ├── ready.js
    │   │   ├── interactionCreate.js
    │   │   ├── messageCreate.js
    │   │   └── voiceStateUpdate.js
    │   ├── music/
    │   │   ├── manager.js        # Quản lý GuildPlayer theo server
    │   │   ├── player.js         # Hàng đợi, ffmpeg, loop, panel
    │   │   └── panelActions.js   # Xử lý select/button
    │   └── ui/
    │       ├── theme.js          # Màu, divider, helper embed
    │       ├── panel.js          # Embed + components phòng nhạc
    │       └── help.js           # Embed + menu trợ giúp
    └── web/
        ├── server.js             # Express app
        ├── routes/
        │   └── api.js            # /api/health, /api/music, stream Range
        └── public/
            ├── index.html
            ├── css/
            │   ├── input.css     # Nguồn Tailwind
            │   └── tailwind.css  # CSS đã build (đã commit sẵn)
            └── js/
                ├── main.js
                ├── utils.js
                ├── pomodoro.js
                ├── todo.js
                ├── notes.js
                └── player.js
```

---

## 🧰 Yêu cầu hệ thống

| Thành phần | Phiên bản / ghi chú |
| --- | --- |
| **Node.js** | **≥ 22.12** (do `@discordjs/voice` yêu cầu). Khuyến nghị Node 22 LTS. |
| npm | ≥ 10 |
| Discord | Tài khoản + server bạn có quyền quản lý |
| ffmpeg | Không bắt buộc cài tay — `ffmpeg-static` tự tải binary khi `npm install` |
| Trình duyệt | Chrome / Edge / Firefox / Safari bản mới |

---

## 🚀 Cài đặt từ đầu

### Bước 1 — Lấy mã nguồn & cài dependency

```bash
git clone <repo-url> thanhhungbot
cd thanhhungbot

# Windows: copy .env.example .env
cp .env.example .env

npm install
```

> ⚠️ Đừng dùng `npm install --ignore-scripts` — script postinstall của `ffmpeg-static`
> cần chạy để tải binary ffmpeg. Nếu mạng công ty chặn, xem mục **Cài ffmpeg thủ công**.

### Bước 2 — Tạo Discord Application

1. Mở <https://discord.com/developers/applications> → **New Application** → đặt tên (ví dụ `ThanhHung Bot`).
2. Tab **General Information** → copy **Application ID** → dán vào `CLIENT_ID` trong `.env`.
3. Tab **Bot** → **Reset Token** → copy token → dán vào `DISCORD_TOKEN` trong `.env`.
   *(Token chỉ hiện một lần — nếu lộ, bấm Reset ngay.)*

### Bước 3 — Bật Intents

Vẫn ở tab **Bot**, kéo xuống **Privileged Gateway Intents**:

| Intent | Trạng thái | Vì sao cần |
| --- | --- | --- |
| **Message Content Intent** | ✅ **BẬT (bắt buộc)** | Để bot đọc lệnh prefix `hplay`, `hhelp`… |
| Server Members Intent | ⬜ không bắt buộc | Chỉ cần nếu bạn muốn cache đầy đủ danh sách thành viên |
| Presence Intent | ⬜ không bắt buộc | Bot không dùng |

Bấm **Save Changes**.

> Nếu tắt Message Content, slash command vẫn chạy nhưng prefix `h` sẽ **im lặng** —
> đây là lỗi phổ biến nhất khi mới cài bot.

### Bước 4 — Mời bot vào server

1. Tab **OAuth2 → URL Generator**.
2. **Scopes**: chọn `bot` và `applications.commands`.
3. **Bot Permissions**: chọn tối thiểu
   `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`, `Connect`, `Speak`.
4. Copy URL ở cuối trang → mở trên trình duyệt → chọn server → **Authorize**.

> Muốn lấy nhanh link mời: sau khi điền `CLIENT_ID`, khởi động dự án và bấm nút **Mời bot**
> trên website — link được tạo sẵn với đúng quyền.

### Bước 5 — Cài ffmpeg (nếu cần)

`npm install` đã tải sẵn ffmpeg qua `ffmpeg-static`, bạn có thể bỏ qua bước này.
Kiểm tra bằng log khi chạy `npm start`:

```
INFO  [main]  ffmpeg: .../node_modules/ffmpeg-static/ffmpeg (ffmpeg-static)
```

Nếu muốn dùng ffmpeg hệ thống:

**Windows**
```powershell
winget install Gyan.FFmpeg
# hoặc: choco install ffmpeg
# Mở lại terminal rồi kiểm tra:
ffmpeg -version
```

**macOS**
```bash
brew install ffmpeg
ffmpeg -version
```

**Ubuntu / Debian**
```bash
sudo apt update && sudo apt install -y ffmpeg
ffmpeg -version
```

Sau đó đặt đường dẫn trong `.env`:

```env
FFMPEG_PATH=/usr/bin/ffmpeg        # Linux/macOS
# FFMPEG_PATH=C:\ffmpeg\bin\ffmpeg.exe   # Windows
```

Nếu `ffmpeg-static` tải lỗi nhưng máy đã có ffmpeg, cứ để trống `FFMPEG_PATH` —
bot sẽ tự dùng `ffmpeg` trong PATH.

### Bước 6 — Điền `.env`

```env
DISCORD_TOKEN=your-bot-token
CLIENT_ID=123456789012345678
PORT=3000

# Tuỳ chọn
PREFIX=h
GUILD_ID=                    # điền ID server khi dev để slash command cập nhật tức thì
AUTO_DEPLOY=true
FFMPEG_PATH=
MUSIC_DIR=music
MUSIC_EXTENSIONS=.mp3
PUBLIC_URL=                  # mặc định http://localhost:3000
```

### Bước 7 — Thêm nhạc

Thả file `.mp3` vào thư mục `music/` (có thể tạo thư mục con):

```
music/
├── Lo-fi Focus - Mưa Đêm Sài Gòn.mp3
├── Piano Chill - Học Bài.mp3
└── Thư viện/
    └── Ambient - Sáng Sớm Tĩnh Lặng.mp3
```

- Đặt tên `Nghệ sĩ - Tên bài.mp3` để menu hiển thị đẹp.
- Hoặc nhúng tag ID3 (title/artist) — bot ưu tiên đọc tag.
- Dự án có sẵn 8 bài demo 32 giây. Tạo lại bằng `npm run make:samples`.
- Hỗ trợ thêm định dạng khác (`.m4a`, `.wav`, `.ogg`, `.flac`) qua `MUSIC_EXTENSIONS`.

### Bước 8 — Chạy

```bash
npm start
```

Kết quả mong đợi:

```
READY [main]  Website học tập: http://localhost:3000
READY [main]  Thư viện nhạc: /.../thanhhungbot/music
INFO  [main]  Tìm thấy 8 file nhạc trong thư viện.
READY [ready] Đã đăng nhập: ThanhHung Bot#1234
READY [deploy] Đã đăng ký 9 slash command global...
```

Mở <http://localhost:3000> để dùng website, và gõ `/help` hoặc `hhelp` trong Discord.

---

## 🕹️ Danh sách lệnh

| Slash | Prefix | Chức năng |
| --- | --- | --- |
| `/help [category]` | `hhelp`, `hh`, `hguide` | Bảng hướng dẫn theo danh mục |
| `/play [song]` | `hplay`, `hp` | Vào voice, quét nhạc, mở menu chọn bài |
| `/pause` | `hpause` | Tạm dừng / tiếp tục |
| `/resume` | `hresume` | Tiếp tục phát |
| `/skip` | `hskip`, `hs`, `hnext` | Bỏ qua bài hiện tại |
| `/loop [mode]` | `hloop`, `hlap` | `off` / `track` / `queue` (không tham số = chuyển vòng) |
| `/stop` | `hstop`, `hleave` | Dừng, xoá hàng đợi, rời kênh |
| `/queue` | `hqueue`, `hq` | Xem hàng đợi |
| `/nowplaying` | `hnp` | Chi tiết bài đang phát + thanh tiến trình |

Ghi chú:

- Viết liền (`hplay`) hoặc tách (`h play`) đều được.
- `/play` có **autocomplete**: gõ vài chữ là chọn được bài ngay.
- Lệnh có cooldown 1.5 giây/người dùng để tránh spam.

### Menu phòng nhạc

```
┌──────────────────────────────────────────────┐
│ THANHHUNG BOT · PHÒNG NHẠC                   │
│ ▶️  Đang phát  ·  Study Room                 │
│                                              │
│ **Mưa Đêm Sài Gòn**                          │
│ Lo-fi Focus · 0:32 · yêu cầu bởi @bạn        │
│ ━━━━━━━━━━━━━━━━━━━━                         │
│ Tiếp theo · còn 2 bài                        │
│ 01 **Góc Học Tập** · 0:32                    │
│ 02 **Đêm Không Ngủ** · 0:32                  │
│                                              │
│ Trạng thái   Lặp lại      Hàng đợi           │
│ ▶️ Đang phát  ➖ Tắt       🎵 2 bài           │
├──────────────────────────────────────────────┤
│  🎵 Chọn bài để phát hoặc thêm vào hàng đợi  │
│  [⏸️ Tạm dừng] [⏭️ Bài tiếp] [🔁 Lặp] [⏹️ Dừng]│
│  [◀️ Trang trước] [Trang 1/2] [Trang sau ▶️]  │
└──────────────────────────────────────────────┘
```

Chỉ người dùng **ở cùng kênh thoại với bot** mới điều khiển được (riêng nút Dừng thì ai cũng bấm được để gỡ kẹt).

---

## 🌐 Website học tập

- **Pomodoro**: bấm `Bắt đầu`, hoặc nhấn `Space`. Chip `Học / Nghỉ ngắn / Nghỉ dài` để đổi chế độ. Nút ⚙️ mở cài đặt thời lượng, chu kỳ nghỉ dài, tự động chuyển phiên và âm thanh.
- **To-do**: Enter để thêm, click ô vuông để đánh dấu, nháy đúp vào chữ để sửa, nút thùng rác để xoá.
- **Ghi chú**: gõ là tự lưu, `Ctrl/⌘ + S` lưu ngay.
- **Nhạc**: bấm bài để phát, nút ↻ quét lại thư mục; bài đang phát được đánh dấu và có equalizer nhỏ.

Toàn bộ dữ liệu học tập nằm trong `localStorage` của trình duyệt — không gửi lên server.

### API

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| GET | `/api/health` | Trạng thái app/bot, link mời bot |
| GET | `/api/music?refresh=1` | Danh sách bài (id, title, artist, duration, streamUrl) |
| GET | `/api/music/:id` | Chi tiết một bài |
| GET | `/api/music/:id/stream` | Stream audio, hỗ trợ `Range` (tua nhạc) |

---

## 🧪 Kiểm tra & tiện ích

```bash
npm run check        # kiểm tra cú pháp, slash command, giới hạn Embed (250+ assertions)
npm run deploy       # đăng ký lại slash command thủ công
npm run make:samples # tạo lại 8 bài nhạc demo
npm run dev          # chạy với --watch
npm run build:css    # build lại Tailwind sau khi sửa HTML/JS
npm run watch:css    # build CSS ở chế độ watch
```

> `src/web/public/css/tailwind.css` đã được build sẵn và commit, nên `npm start`
> không cần bước build CSS. Chỉ chạy `build:css` khi bạn sửa class Tailwind.

---

## 🔧 Cách hoạt động (tóm tắt)

1. `src/index.js` tạo Express app (cổng `PORT`) và Discord client, chạy song song.
2. `library.js` quét `./music`, đọc metadata bằng `music-metadata`, cache theo `mtime` → dùng chung cho bot + web.
3. `/play` kiểm tra voice/quyền → `GuildPlayer.connect()` (join voice, subscribe AudioPlayer) → gửi panel.
4. Mỗi bài được giải mã bằng `ffmpeg` (spawn thủ công → PCM 48kHz stereo) → `createAudioResource(StreamType.Raw)` → `AudioPlayer`.
5. Khi bài kết thúc, `_advance()` xử lý loop/hàng đợi; có “sequence guard” để bỏ qua sự kiện Idle cũ, tránh nhảy bài sai.
6. Panel được cập nhật debounce 350ms; khi đóng, bot sửa message thành trạng thái “đã đóng” và rời voice.
7. Web gọi `/api/music` để render playlist và stream qua endpoint có HTTP Range.

---

## 🩺 Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách sửa |
| --- | --- | --- |
| Bot online nhưng gõ `hplay` không phản hồi | Chưa bật **Message Content Intent** | Developer Portal → Bot → Privileged Intents → bật → lưu → khởi động lại |
| Slash command không xuất hiện | Chưa deploy / global chậm | `npm run deploy`, hoặc điền `GUILD_ID` rồi chạy lại |
| `Invalid token` | Token sai hoặc đã reset | Lấy token mới, dán lại `.env`, không có khoảng trắng |
| Bot không vào kênh thoại | Thiếu quyền Connect/Speak hoặc kênh đầy | Cấp quyền cho bot tại kênh đó |
| Vào kênh nhưng không có tiếng | Thiếu ffmpeg | Xem lại Bước 5, chạy `npm rebuild ffmpeg-static` |
| `Missing Access` khi phát nhạc | Bot không thấy kênh voice | Bật View Channel cho bot |
| Web báo 404 khi tua nhạc | File đã bị xoá/đổi tên | Bấm ↻ quét lại, kiểm tra `./music` |
| Cổng 3000 bị chiếm | Ứng dụng khác đang dùng | Đổi `PORT=3001` trong `.env` |
| Trình duyệt báo lỗi font | Không có mạng để tải Google Fonts | Không ảnh hưởng chức năng, font hệ thống thay thế |
| Lỗi voice liên quan `davey` | Một số hệ điều hành thiếu prebuild native | `npm rebuild @snazzah/davey` hoặc cập nhật Node 22 bản mới |

Xem log chi tiết: `DEBUG=1 npm start`.

---

## 🔐 Ghi chú triển khai

- **Không commit `.env`** (đã nằm trong `.gitignore`). Nếu token lộ, Reset ngay trên Developer Portal.
- Website mặc định chỉ dành cho máy cá nhân. Nếu deploy công khai, hãy đặt sau reverse proxy (Nginx/Caddy) + xác thực, vì API stream có thể bị lạm dụng.
- Chạy nền bằng PM2:

  ```bash
  npm install -g pm2
  pm2 start src/index.js --name focus-studio
  pm2 save && pm2 startup
  ```

- File nhạc chỉ dùng cho mục đích cá nhân/học tập — hãy tôn trọng bản quyền.

---

## 📄 License

Dự án phát hành theo giấy phép **Apache-2.0** (xem [LICENSE](LICENSE)).
