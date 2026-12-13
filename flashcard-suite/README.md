# Flashcard Suite — Bot Discord phát MP3 & Web học flashcard

Bộ dự án gồm **hai phần độc lập**, không cần build, không cần database:

| Phần | Thư mục | Công nghệ | Chạy bằng |
|---|---|---|---|
| **A. Bot Discord** phát nhạc MP3 nội bộ, có menu chọn bài, hàng đợi và nút điều khiển | `bot-discord/` | Node.js + discord.js v14 + @discordjs/voice + prism-media + music-metadata | `npm start` |
| **B. Web học flashcard** 3 chế độ, quản lý bộ thẻ, xuất/nhập JSON | `web-flashcard/` | 1 file HTML + CSS + JavaScript thuần | Mở `index.html` |

Toàn bộ giao diện, thông báo, hướng dẫn và comment trong mã nguồn đều bằng **tiếng Việt**. Tên biến/hàm bằng tiếng Anh.

---

## 1. Cấu trúc thư mục đầy đủ

```text
flashcard-suite/
├── README.md                        # Tài liệu này
├── bot-discord/
│   ├── .env.example                 # Mẫu biến môi trường (token, prefix…)
│   ├── .gitignore                   # Bỏ qua node_modules, .env, log
│   ├── package.json                 # Khai báo dependency + engines Node
│   ├── music/
│   │   ├── README.md                # Quy tắc đặt tên file nhạc
│   │   ├── Ambient - Sáng Sớm Tĩnh Lặng.mp3
│   │   ├── Ambient - Thư Viện Chiều.mp3
│   │   ├── Chill - Đèn Bàn Và Sách.mp3
│   │   ├── Lo-fi Focus - Cà Phê Muộn.mp3
│   │   ├── Lo-fi Focus - Đêm Không Ngủ.mp3
│   │   ├── Lo-fi Focus - Góc Học Tập.mp3
│   │   ├── Lo-fi Focus - Mưa Đêm Sài Gòn.mp3
│   │   └── Piano Chill - Học Bài.mp3
│   └── src/
│       ├── index.js                 # Điểm khởi động bot
│       ├── config.js                # Đọc .env, màu embed, giới hạn
│       ├── commands/
│       │   ├── help.js              # /help và hhelp
│       │   └── play.js              # /play và hplay
│       ├── events/
│       │   ├── interactionCreate.js # Điều phối slash command, select, button
│       │   └── messageCreate.js     # Lệnh chữ hhelp/hplay
│       ├── player/
│       │   ├── manager.js           # Player, hàng đợi, voice, embed điều khiển
│       │   ├── menu.js              # Menu chọn bài + phân trang
│       │   └── buttons.js           # Tạm dừng / Bỏ qua / Dừng
│       └── utils/
│           ├── scanMusic.js         # Quét ./music + đọc thời lượng
│           ├── format.js            # Định dạng thời lượng, tên, cắt chuỗi
│           ├── logger.js            # Log màu ra console
│           └── context.js           # Cầu nối slash command ↔ prefix command
├── web-flashcard/
│   └── index.html                   # Toàn bộ HTML + CSS + JS của web
└── preview/
    ├── desktop-flip.png
    ├── desktop-flipped.png
    ├── desktop-quiz.png
    ├── desktop-quiz-feedback.png
    ├── desktop-manage.png
    ├── mobile-flip.png
    └── mobile-quiz.png
```

> `node_modules/` chỉ xuất hiện sau khi chạy `npm install` và đã được `.gitignore` bỏ qua.

---

# PHẦN A — BOT DISCORD PHÁT NHẠC MP3

## A1. Yêu cầu hệ thống

| Thành phần | Yêu cầu | Ghi chú |
|---|---|---|
| Node.js | **>= 22.12.0** | Xem mục “Điểm mâu thuẫn” ở cuối tài liệu |
| npm | >= 10 | Đi kèm Node.js |
| FFmpeg | Có trong PATH **hoặc** để `ffmpeg-static` tự tải | Bắt buộc để giải mã MP3 sang PCM |
| Discord Bot | Token + quyền vào kênh thoại | Tạo tại Discord Developer Portal |
| Kênh thoại | Bot cần quyền **View Channel**, **Connect**, **Speak** | Kiểm tra trước khi phát |

Kiểm tra phiên bản:

```bash
node -v    # cần v22.12.0 trở lên, khuyến nghị v22 LTS mới nhất
npm -v
```

## A2. Cài đặt từng bước (dành cho người mới)

### Bước 1 — Tạo ứng dụng Discord

1. Mở <https://discord.com/developers/applications> → **New Application** → đặt tên (ví dụ `Music Bot`) → **Create**.
2. Vào **General Information**, copy **Application ID** (dùng cho `CLIENT_ID` và link mời).
3. Vào **Bot** → **Reset Token** → **Copy** token. Token chỉ hiện một lần; không chia sẻ, không commit lên Git.

### Bước 2 — Bật MESSAGE CONTENT INTENT

Vào **Bot** → mục **Privileged Gateway Intents** → bật **MESSAGE CONTENT INTENT** → **Save Changes**.

Đây là intent bắt buộc để bot đọc được lệnh chữ `hhelp`, `hplay`. Nếu tắt, slash command vẫn chạy nhưng prefix command sẽ không nhận được nội dung tin nhắn.

Không cần bật *Presence Intent* hay *Server Members Intent*.

### Bước 3 — Mời bot vào server

Tạo link mời với **scopes** `bot` + `applications.commands` và các quyền cơ bản:

```text
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=3230720&scope=bot%20applications.commands
```

Thay `YOUR_CLIENT_ID` bằng Application ID. Quyền `3230720` gồm:

- View Channels
- Send Messages
- Embed Links
- Read Message History
- Connect
- Speak

Khi mở link, chọn server → **Authorize**. Bot cần được cấp quyền tại đúng kênh thoại sẽ dùng.

### Bước 4 — Cài FFmpeg

Cách khuyến nghị: để npm tự tải binary của `ffmpeg-static` trong `npm install`.

Nếu `ffmpeg-static` tải thất bại (mạng chặn, proxy, TLS), cài FFmpeg hệ thống:

- **Windows:** `winget install Gyan.FFmpeg` (hoặc tải từ ffmpeg.org và thêm thư mục `bin` vào PATH).
- **macOS:** `brew install ffmpeg`
- **Ubuntu/Debian:** `sudo apt update && sudo apt install ffmpeg`

Kiểm tra:

```bash
ffmpeg -version
```

`prism-media` tự tìm `ffmpeg-static` trước, sau đó mới tìm lệnh `ffmpeg` trong PATH.

### Bước 5 — Cài dependency và cấu hình

```bash
cd flashcard-suite/bot-discord
npm install
```

Mở `.env.example`, sao chép thành `.env`:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Điền tối thiểu:

```dotenv
DISCORD_TOKEN=token_thật_của_bạn
CLIENT_ID=application_id
PREFIX=h
MUSIC_DIR=music
```

`GUILD_ID` là tuỳ chọn. Nếu điền, slash command được đăng ký riêng cho server đó và **hiện ngay lập tức**. Nếu để trống, bot đăng ký global (Discord có thể mất vài phút đến 1 giờ mới hiện).

### Bước 6 — Thêm nhạc

Thư mục `music/` đã có 8 file mẫu 32 giây. Thay bằng nhạc của bạn:

- Chỉ file `.mp3`, nằm **ngay trong** `music/`, không quét thư mục con.
- Tên file có thể dùng dấu `_`; khi hiển thị bot đổi `_` thành dấu cách.
- Danh sách sắp xếp A → Z theo tên hiển thị.

### Bước 7 — Chạy bot

```bash
npm start
# hoặc
node src/index.js
```

Log thành công trông như sau:

```text
[bot] Đã đăng nhập: Music Bot#1234
[bot] Đang phục vụ 1 server.
[bot] ffmpeg: 6.x
[bot] Thư mục nhạc: /.../bot-discord/music · 8 file .mp3.
[bot] Link mời bot: https://discord.com/oauth2/authorize?...
[bot] Đã đăng ký 2 lệnh cho server "Server ABC".
```

Nếu thiếu token, bot dừng ngay với thông báo tiếng Việt hướng dẫn tạo `.env`.

## A3. Danh sách lệnh

| Lệnh slash | Lệnh chữ | Mô tả |
|---|---|---|
| `/help` | `hhelp` | Embed hướng dẫn: mô tả, cách dùng, ví dụ, footer `Nhạc được lấy từ thư mục ./music trên server` |
| `/play` | `hplay` | Kiểm tra kênh thoại → quét `./music` → mở menu chọn bài |

Lệnh chữ dùng tiền tố lấy từ `PREFIX` trong `.env` (mặc định `h`). Hỗ trợ cả `hplay` và `h play`, không phân biệt hoa/thường.

### Menu chọn bài

- Tiêu đề: **Chọn bài hát để phát**
- Mô tả: **Chọn một bài trong danh sách bên dưới, bot sẽ vào kênh thoại và phát ngay.**
- Footer: `Server ABC — 12 bài trong thư mục`
- Màu embed xanh lá `#2ecc71`, dùng thống nhất cho mọi embed của bot.
- Mỗi option: số thứ tự + tên bài (tối đa **90 ký tự**), mô tả là thời lượng dạng `3:45`.
- Tối đa **25 option/trang** (giới hạn của Discord). Nếu nhiều hơn, có nút **Trang trước** / **Trang sau**, bấm là embed cập nhật tại chỗ.
- Chọn bài → bot trả lời tạm **“🎧 Đang mở bài...”** → xoá tin nhắn tạm → vào kênh thoại → phát nhạc → gửi bảng điều khiển.
- Nếu đang phát bài khác, bài mới được thêm vào hàng đợi và bot báo vị trí.

### Bảng điều khiển & hàng đợi

Embed “Nhạc đang phát” hiển thị:

- Tên bài, thời lượng, người yêu cầu, trạng thái (đang phát / tạm dừng).
- Số bài còn lại trong hàng đợi.

Ba nút:

| Nút | Hành vi |
|---|---|
| ⏸️ Tạm dừng / ▶️ Tiếp tục | Một nút đổi nhãn theo trạng thái thật của player |
| ⏭️ Bỏ qua | Chuyển ngay sang bài kế tiếp; hết hàng đợi thì chuyển sang trạng thái chờ |
| ⏹️ Dừng & rời kênh | Xoá hàng đợi, rời kênh thoại, xoá tin nhắn trình phát |

Chỉ thành viên đang ở **cùng kênh thoại với bot** mới bấm được; người khác nhận thông báo tạm:

> Bạn cần vào cùng kênh thoại với bot.

Sau khi hết hàng đợi, bot cập nhật embed sang trạng thái nghỉ, chờ **5 phút**. Nếu không có bài mới, bot tự rời kênh và xoá tin nhắn trình phát.

### Bảng lỗi

| Tình huống | Phản hồi |
|---|---|
| Người dùng không ở kênh thoại | `Bạn cần vào một kênh thoại trước đã nhé.` |
| Bot đang phát ở kênh khác | Nêu tên kênh hiện tại, yêu cầu vào đúng kênh |
| Thiếu thư mục `music/` | Hướng dẫn tạo thư mục cạnh `package.json` và chép file `.mp3` vào |
| Thư mục rỗng | Hướng dẫn thêm file `.mp3`, nêu rõ không quét thư mục con |
| File MP3 hỏng | Nêu tên bài, bỏ qua và phát bài kế tiếp |
| Thiếu quyền voice | Liệt kê chính xác quyền còn thiếu (View Channel / Connect / Speak) |
| Bot bị ngắt khỏi voice | Dọn player, hàng đợi, tin nhắn; gửi thông báo và gợi ý dùng lại `/play` |
| Không tìm thấy FFmpeg | Hướng dẫn `npm install` lại hoặc cài FFmpeg vào PATH |

Mọi lỗi với slash command đều trả lời dạng **ephemeral** (chỉ người gọi thấy), trừ thông báo trong kênh khi bot mất kết nối.

## A4. Quyết định kỹ thuật

### Vì sao dùng `music-metadata` thay vì `ffprobe`?

- `ffprobe` cần cài FFmpeg **và** đi kèm binary riêng; `ffmpeg-static` chỉ cung cấp `ffmpeg`, không có `ffprobe`.
- `music-metadata` thuần JavaScript, chạy trên Windows/macOS/Linux, đọc thời lượng trực tiếp từ header MP3.
- Có cache theo `mtime + size` nên lần mở menu sau nhanh hơn.
- File hỏng/không đọc được → thời lượng `--:--`; khi phát sẽ báo lỗi và bỏ qua.

### `prism-media` dùng để làm gì?

- `prism-media` tạo transform stream gọi FFmpeg với tham số cố định: giải mã MP3 → PCM `s16le`, 48 kHz, stereo.
- `@discordjs/voice` nhận PCM qua `StreamType.Raw` rồi mã hoá Opus để gửi lên Discord.
- `prism-media` tự tìm FFmpeg (`ffmpeg-static` trước, sau đó PATH), nên không cần hardcode đường dẫn.

### Vì sao nút phân trang không nằm cùng hàng với select?

Yêu cầu ban đầu ghi “2 nút Trang trước / Trang sau nằm cùng hàng với menu select”. Discord **không cho phép** trộn `StringSelectMenu` và `Button` trong cùng một `ActionRow`; mỗi action row chỉ chứa một trong hai loại. Nếu cố gắng, API trả lỗi và menu không gửi được.

Cách đã triển khai:

- Hàng 1: select 25 option.
- Hàng 2: **Trang trước** — **Trang 1/3** (nút hiển thị, bị khoá) — **Trang sau**.

Chức năng phân trang giữ nguyên đúng yêu cầu; chỉ khác vị trí hiển thị.

### Vì sao chọn `opusscript@0.0.8`?

`@discordjs/voice` cần một thư viện Opus. `prism-media@1.3.5` khai báo peer `opusscript@^0.0.8`; dùng `0.1.1` sẽ khiến `npm install` báo xung đột ERESOLVE. Phiên bản `0.0.8` đã được kiểm tra hoạt động trên Node 22.

Nếu muốn âm thanh tốt hơn và không ngại biên dịch native, có thể thay bằng `@discordjs/opus` (không bắt buộc).

## A5. Mô tả từng file

- **`src/index.js`** — Tạo Discord Client với 4 intent cần thiết, nạp toàn bộ command/event, kiểm tra FFmpeg và thư mục nhạc khi ready. Đăng ký slash command theo `GUILD_ID` hoặc global, in link mời ra console. Xử lý tắt máy an toàn (SIGINT/SIGTERM) và các lỗi promise không được bắt.
- **`src/config.js`** — Đọc `.env` bằng `dotenv`, chuẩn hoá `PREFIX`, đường dẫn `MUSIC_DIR`, màu embed, giới hạn 25 option/90 ký tự/5 phút chờ. Hàm `validateConfig()` trả về danh sách lỗi cấu hình thay vì crash mơ hồ.
- **`src/commands/help.js`** — Khai báo SlashCommandBuilder `/help` chỉ dùng trong guild. Tạo embed liệt kê `/help`, `/play`, nút điều khiển, lưu ý và footer bắt buộc. Dùng chung cho cả slash và prefix qua `CommandContext`.
- **`src/commands/play.js`** — Kiểm tra người dùng có trong kênh thoại không, bot có đang phát ở kênh khác không, và bot có đủ quyền voice không. Quét `./music`, xử lý thư mục thiếu/rỗng bằng thông báo hướng dẫn, sau đó mở menu. Dự phòng trường hợp `interaction.member` chưa có cache bằng cách fetch member.
- **`src/events/interactionCreate.js`** — Phân loại interaction: chat input command, select `music:select:*`, nút phân trang `music:page:*`, nút điều khiển `player:*`. Bọc toàn bộ trong try/catch, trả lời lỗi chung dạng ephemeral nếu xử lý thất bại. Không làm crash bot khi một interaction lỗi.
- **`src/events/messageCreate.js`** — Bỏ qua bot/DM/tin nhắn rỗng; tách tiền tố bằng `parsePrefix()` hỗ trợ `hplay` và `h play`. Tra command theo tên, tạo `CommandContext` từ message rồi thực thi. Tin nhắn thường tình cờ bắt đầu bằng “h” sẽ bị bỏ qua im lặng.
- **`src/player/manager.js`** — Lớp `GuildMusicPlayer` quản lý hàng đợi, kết nối voice, FFmpeg, AudioPlayer và bảng điều khiển. Tự chuyển bài khi kết thúc, báo lỗi file hỏng rồi đi tiếp, chờ 5 phút rồi rời kênh. Kiểm tra quyền, xử lý mất kết nối và dọn dẹp tài nguyên; `PlayerManager` giữ một player cho mỗi guild.
- **`src/player/menu.js`** — Tạo phiên menu trong bộ nhớ (hết hạn sau 15 phút), dựng embed + select 25 option/trang + nút chuyển trang. Xử lý chọn bài: kiểm tra phiên, kênh thoại, vào voice, thêm vào hàng đợi, xoá tin nhắn “Đang mở bài…”. Cập nhật embed tại chỗ khi đổi trang.
- **`src/player/buttons.js`** — Xử lý 3 nút điều khiển, kiểm tra người bấm đang ở cùng kênh thoại với bot. Tạm dừng cập nhật embed ngay; bỏ qua gọi `player.skip()`; dừng trả lời ephemeral rồi huỷ player và xoá bảng điều khiển. Mọi phản hồi lỗi đều ephemeral.
- **`src/utils/scanMusic.js`** — Đọc thư mục bằng `fs.promises`, chỉ lấy file `.mp3` cấp đầu, bỏ file ẩn. Đọc thời lượng song song tối đa 4 file bằng `music-metadata` (import động vì là ESM), cache theo `mtime + size`. Trả về `{ exists, folder, tracks }` đã sắp xếp A → Z.
- **`src/utils/format.js`** — `formatDuration()` đổi giây thành `3:45` hoặc `1:02:05`, giá trị không hợp lệ thành `--:--`. `cleanTrackName()` bỏ đuôi file, đổi `_` thành dấu cách. `truncate()` cắt an toàn theo giới hạn Discord; `escapeMarkdown()` tránh tên file phá layout embed.
- **`src/utils/logger.js`** — Logger nhỏ không phụ thuộc thư viện ngoài, in thời gian + mức log + phạm vi. Có màu ANSI cho dễ đọc và không ảnh hưởng khi chạy trên server. Dùng thống nhất ở mọi module.
- **`src/utils/context.js`** — Lớp `CommandContext` bọc chung dữ liệu của slash command và message. `reply()` tự chọn `reply`/`followUp` cho interaction hoặc `channel.send` cho prefix. Nhờ vậy command chỉ cần viết một lần.
- **`package.json`** — Khai báo `engines.node >= 22.12.0`, các dependency thật đã kiểm tra trên npm và script `start`/`dev`. Không có bước build; `npm start` chạy trực tiếp. `opusscript` được ghim `0.0.8` để tránh xung đột peer với `prism-media`; `ffmpeg-static` tự tải FFmpeg khi `npm install`.
- **`.gitignore`** — Bỏ qua `node_modules/`, `.env`, file log và file rác của hệ điều hành để không vô tình commit token hoặc thư viện cài đặt.
- **`.env.example`** — Mẫu cấu hình có chú thích tiếng Việt cho `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID`, `PREFIX`, `MUSIC_DIR`. Không chứa token thật.
- **`music/README.md`** — Giải thích 8 file nhạc mẫu, quy tắc đặt tên, cách đổi `_` thành dấu cách, chỉ quét file `.mp3` cấp đầu và lưu ý bản quyền.

---

# PHẦN B — WEB HỌC FLASHCARD

## B1. Mở ứng dụng

Cách 1 — mở trực tiếp:

```bash
# Windows
start web-flashcard/index.html

# macOS
open web-flashcard/index.html

# Linux
xdg-open web-flashcard/index.html
```

Cách 2 — chạy bằng HTTP server (khuyến nghị nếu trình duyệt chặn `localStorage` với `file://`):

```bash
cd flashcard-suite/web-flashcard
python3 -m http.server 8080
# mở http://localhost:8080
```

Không cần `npm install`, không cần internet, không có tài khoản hay backend.

## B2. Tính năng

### Dữ liệu mẫu

Lần đầu mở (chưa có dữ liệu trong trình duyệt), ứng dụng tạo sẵn:

1. **Tiếng Anh thông dụng** — 30 thẻ, mặt trước là từ, mặt sau là nghĩa tiếng Việt và một câu ví dụ ngắn.
2. **Kiến thức chung** — 15 thẻ hỏi đáp trung lập.

### Ba chế độ học

| Chế độ | Cách hoạt động |
|---|---|
| **🔄 Lật thẻ** | Hiện mặt trước; nhấp thẻ/`Space` để lật; chọn **Tôi nhớ** hoặc **Cần học lại** |
| **🧠 Trắc nghiệm** | 1 câu hỏi + 4 đáp án (1 đúng, 3 nhiễu lấy từ cùng bộ thẻ); chọn xong hiện đúng/sai và đáp án đúng; cuối phiên có điểm |
| **⚡ Ôn nhanh** | Chỉ gồm các thẻ đang được đánh dấu **Cần học lại**; nếu không còn thẻ nào thì hiện trạng thái chúc mừng |

Khi bộ thẻ có ít hơn 4 đáp án khác nhau, trắc nghiệm hiển thị ít hơn 4 lựa chọn (xem phần Giả định).

### Quản lý bộ thẻ & thẻ

- Tạo bộ thẻ mới bằng nút **+** ở sidebar hoặc nút trong màn hình chào mừng.
- Đổi bộ đang học bằng cách bấm vào tên bộ ở sidebar.
- **+ Thêm thẻ** / **Quản lý thẻ**: thêm, sửa, xoá từng thẻ; xem số đúng/sai/lần học cuối.
- **Xoá bộ**: có hộp thoại xác nhận, xoá cả tiến độ của bộ.
- Tên bộ thẻ tối đa 60 ký tự, không trùng tên (không phân biệt hoa/thường).
- Mỗi thẻ: mặt trước ≤ 500 ký tự, mặt sau ≤ 500 ký tự, ví dụ/ghi chú ≤ 300 ký tự.

### Lưu trữ & lặp lại

- Toàn bộ dữ liệu nằm trong `localStorage` với key `flashcard-studio:v1`.
- Mỗi thẻ lưu: số lần đúng, số lần sai, trạng thái **Cần học lại**, thời điểm học lần cuối.
- Trả lời sai (hoặc chọn **Cần học lại**) → gắn cờ cần ôn.
- Trả lời đúng (hoặc **Tôi nhớ**) → bỏ cờ cần ôn.
- Thứ tự phiên học mới: thẻ **cần ôn lên đầu**, sau đó thẻ có nhiều lần sai hơn, sau đó thẻ lâu chưa học hơn.
- Nếu dữ liệu trong `localStorage` bị hỏng, ứng dụng sao lưu bản hỏng vào `flashcard-studio:v1:backup`, khôi phục 2 bộ thẻ mẫu và hiện toast cảnh báo.

### Phím tắt

| Phím | Tác dụng |
|---|---|
| `Space` / `Enter` | Lật thẻ (chế độ lật & ôn nhanh) |
| `1` | **Cần học lại** (sau khi đã lật thẻ) |
| `2` | **Tôi nhớ** (sau khi đã lật thẻ) |
| `1` – `4` (tối đa 6) | Chọn đáp án trong trắc nghiệm |
| `Esc` | Đóng hộp thoại/modal đang mở |

### Xuất / nhập JSON

- **Xuất JSON** tải file `flashcard-backup-YYYY-MM-DD.json` chứa toàn bộ bộ thẻ, thẻ, tiến độ và bộ đang chọn.
- **Nhập JSON** đọc file, **kiểm tra toàn bộ dữ liệu trước**, hiện hộp thoại xác nhận ghi đè, chỉ thay dữ liệu khi người dùng bấm xác nhận.
- Dữ liệu sai **không bao giờ** được ghi vào localStorage; lỗi hiện bằng toast tiếng Việt.
- Tệp tối đa 2 MB.

Định dạng file:

```json
{
  "app": "flashcard-studio",
  "version": 1,
  "exportedAt": "2026-12-13T08:00:00.000Z",
  "activeDeckId": "deck_...",
  "decks": [
    {
      "id": "deck_...",
      "name": "Tiếng Anh thông dụng",
      "createdAt": 1765612800000,
      "cards": [
        {
          "id": "card_...",
          "front": "abandon",
          "back": "từ bỏ, ruồng bỏ",
          "example": "He had to abandon the plan because of the storm.",
          "stats": {
            "correct": 2,
            "wrong": 1,
            "needsReview": true,
            "lastReviewedAt": 1765616400000
          }
        }
      ]
    }
  ]
}
```

Quy tắc kiểm tra khi nhập:

- Phải là object JSON có mảng `decks` (chấp nhận cả file chỉ là mảng bộ thẻ).
- Danh sách không được rỗng; mỗi bộ phải có `name` 1–60 ký tự, không trùng tên.
- `cards` phải là mảng, tối đa 2000 thẻ/bộ.
- Mỗi thẻ phải có `front` và `back` khác rỗng, ≤ 500 ký tự; `example` ≤ 300 ký tự.
- `stats` sai kiểu sẽ được chuẩn hoá về 0; `id` thiếu/trùng sẽ được sinh lại.
- Nếu bất kỳ thẻ/bộ nào sai, toàn bộ file bị từ chối (không nhập một phần).

### Giao diện

- Tông màu pastel nhạt (xanh indigo + mint + kem), chữ tối, độ tương phản cao.
- Responsive: desktop 2 cột; tablet/mobile 1 cột, bộ thẻ xếp lưới 2 cột, nút lớn dễ chạm.
- Có `prefers-reduced-motion`, focus ring rõ ràng, `aria-live` cho vùng học và toast.
- Xem trước: `preview/desktop-flip.png`, `preview/desktop-quiz.png`, `preview/desktop-manage.png`, `preview/mobile-flip.png`, `preview/mobile-quiz.png`.

## B3. Mô tả file

- **`web-flashcard/index.html`** — Chứa toàn bộ HTML, CSS và JavaScript của ứng dụng trong một file duy nhất để mở offline không cần build. Phần CSS định nghĩa palette pastel, thẻ lật 3D, trắc nghiệm, modal, toast và responsive. Phần JS gồm dữ liệu mẫu, chuẩn hoá/kiểm tra JSON, localStorage, phiên học 3 chế độ, CRUD bộ thẻ/thẻ và xuất/nhập file. Không gọi API hay tài nguyên ngoài.

---

## 2. Kiểm thử đã thực hiện

### Bot

- `node --check` toàn bộ 13 file JavaScript: không lỗi cú pháp.
- Harness 36 assertion: định dạng thời lượng/tên, parser prefix (`hhelp`, `h play`, `HPLAY`, nhiều khoảng trắng, tin nhắn thường), cấu trúc embed/menu, giới hạn 25 option, cắt 90 ký tự, footer, quyền voice, panel, huỷ player.
- Quét thật thư mục `music/`: 8 file, thời lượng đọc đúng `0:32`.
- Giả lập thiếu FFmpeg: bot báo lỗi, bỏ qua bài, không treo.
- `node src/index.js` không có `.env`: dừng với thông báo tiếng Việt đúng hướng dẫn.
- **Chưa thể test phát tiếng thật trong môi trường sandbox** vì không có token Discord và `ffmpeg-static` không tải được binary (cài đặt bằng `--ignore-scripts`). Cần chạy thử trên máy bạn theo hướng dẫn.

### Web

- 43 kiểm tra bằng jsdom: dữ liệu mẫu, 3 chế độ, đúng/sai, needsReview, sắp xếp thẻ cần ôn, CRUD, XSS, xuất/nhập, xác nhận ghi đè, dữ liệu hỏng, localStorage, bàn phím, trạng thái rỗng.
- Chromium headless: desktop 1440px và mobile 390/360/320px; không lỗi console, không tràn ngang, tên ứng dụng không bị cắt, modal không tràn.
- Đã chụp ảnh giao diện desktop/mobile và xem lại bằng mắt.

---

## 3. Giả định

1. **Chỉ hỗ trợ MP3** đúng như yêu cầu; không quét `.flac`, `.wav`, `.m4a`, không đệ quy thư mục con.
2. **Một player cho mỗi server.** Người dùng phải vào cùng kênh thoại với bot; bot không tự chuyển kênh khi đang phát.
3. **Không có loop/shuffle/volume/seek** vì không nằm trong yêu cầu.
4. **Chờ 5 phút** sau khi hết hàng đợi rồi mới rời kênh và xoá tin nhắn trình phát.
5. **Thời lượng** lấy từ metadata; file không đọc được hiển thị `--:--` và sẽ báo lỗi khi phát.
6. **Menu hết hạn sau 15 phút** để tránh giữ dữ liệu vô hạn. Chọn lại menu cũ sẽ được nhắc dùng `/play`.
7. **Dữ liệu flashcard chỉ lưu trong trình duyệt.** Xoá dữ liệu trình duyệt hoặc dùng chế độ ẩn danh sẽ mất dữ liệu nếu chưa xuất JSON.
8. **Nhập JSON là ghi đè toàn bộ**, không merge; luôn hỏi xác nhận sau khi kiểm tra hợp lệ.
9. **Trắc nghiệm cần tối thiểu 4 đáp án khác nhau.** Nếu toàn bộ dữ liệu có ít hơn 4 mặt sau khác nhau, hiển thị ít lựa chọn hơn (không tạo đáp án giả).
10. **Thẻ cần ôn rời khỏi danh sách ôn nhanh** sau khi được trả lời đúng hoặc đánh dấu **Tôi nhớ**; lịch sử sai vẫn được giữ để sắp xếp ưu tiên.
11. **Emoji hiển thị theo font hệ điều hành.** Trên máy thiếu font emoji, một số biểu tượng có thể thành ô vuông; chức năng không bị ảnh hưởng.
12. **Không có xác thực người dùng** vì yêu cầu là ứng dụng offline cá nhân, không tài khoản.

## 4. Điểm mâu thuẫn / khác biệt so với yêu cầu ban đầu

1. **Node 18+ không còn đúng với thư viện voice hiện tại.** `@discordjs/voice@0.19.2` yêu cầu Node **>= 22.12.0**. Dự án ghi `engines.node >= 22.12.0` và tài liệu hướng dẫn Node 22 LTS. Nếu bắt buộc Node 18, phải hạ phiên bản `@discordjs/voice`/`discord.js` và có thể mất hỗ trợ DAVE của Discord — không nên.
2. **Không thể đặt select và nút phân trang trong cùng một hàng.** Discord API chỉ cho một action row chứa select *hoặc* button. Đã tách thành 2 hàng, giữ nguyên chức năng và số option 25/trang.
3. **Yêu cầu “1 hàng tối đa 5 nút”** không ảnh hưởng ở đây: hàng phân trang chỉ có 3 nút.
4. **Yêu cầu “Node 18+”** xuất hiện cùng yêu cầu dùng `@discordjs/voice` bản mới nhất; hai điều này xung đột. Ưu tiên thư viện voice mới nhất để bot hoạt động với Discord hiện tại.
5. **Tên file nhạc mẫu có dấu tiếng Việt** (ví dụ `Đêm Không Ngủ`). Bot xử lý Unicode bình thường; nếu hệ điều hành/terminal gặp lỗi font khi copy, đổi sang tên không dấu.
6. **`music-metadata` là ESM** trong khi dự án CommonJS; đã dùng `await import()` thay vì đổi toàn bộ dự án sang ESM.

---

## 5. Xử lý sự cố nhanh

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Bot không online | Token sai/thiếu, `.env` không nằm cạnh `package.json` | Kiểm tra log, tạo lại token, đảm bảo file tên đúng `.env` |
| Slash command không hiện | Đăng ký global chưa lan truyền | Điền `GUILD_ID` vào `.env`, khởi động lại |
| `hhelp` không phản hồi | Chưa bật MESSAGE CONTENT INTENT | Bật trong Developer Portal → Bot |
| Bot vào kênh rồi không phát | Thiếu FFmpeg | Chạy `npm install` lại hoặc cài FFmpeg vào PATH |
| “Bot còn thiếu quyền…” | Quyền kênh thoại bị giới hạn | Cấp View Channel, Connect, Speak cho bot tại kênh đó |
| “Không tìm thấy thư mục” | Chưa tạo `music/` hoặc chạy sai thư mục | Tạo `bot-discord/music/`, thêm file `.mp3` |
| Web mất dữ liệu | Xoá localStorage/chế độ ẩn danh | Dùng **Xuất JSON** để sao lưu định kỳ |
| Web không lưu được | Trình duyệt chặn `file://` | Chạy `python3 -m http.server` và mở qua localhost |

---

## 6. Giấy phép & bản quyền

- Mã nguồn mẫu dùng cho mục đích học tập.
- Chỉ phát những file nhạc mà bạn có quyền sử dụng.
- 8 file MP3 trong `music/` là âm thanh mẫu được tạo tự động, không chứa nội dung có bản quyền.
