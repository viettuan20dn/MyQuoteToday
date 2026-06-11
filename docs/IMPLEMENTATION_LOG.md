# My Quote Today - Implementation Log

Tài liệu này ghi lại các bước đã thực hiện để xây dựng My Quote Today, trạng
thái hiện tại và cách quay lại các mốc trước. Thời gian trong tài liệu dùng múi
giờ Việt Nam (`Asia/Ho_Chi_Minh`).

> Lưu ý: tài khoản, mật khẩu và SMTP key không nằm trong file này. Xem file local
> `docs/CREDENTIALS.local.md`, file đó đã được loại khỏi Git.

## 1. Thông tin dự án

- Repository: `https://github.com/viettuan20dn/MyQuoteToday`
- Branch làm việc chính: `dev`
- Branch ổn định ban đầu: `main`
- Frontend: Vue 3, TypeScript, Vite
- Backend: Supabase Auth, Database và Storage
- Hosting dự kiến: GitHub Pages
- CI/CD: GitHub Actions chạy thủ công bằng `workflow_dispatch`
- Supabase project ref: `qexaeonqmqbzjaktlqkx`
- Supabase URL: `https://qexaeonqmqbzjaktlqkx.supabase.co`
- Brevo support ticket: `5408889`

## 2. Yêu cầu ban đầu

1. Website cá nhân hiển thị một quote mỗi ngày.
2. Quote trong ngày không được đổi sang quote khác.
3. Có trang Admin để tự thêm và quản lý quote.
4. Dùng Vue để có thể mở rộng sau này.
5. Có thể public website cho người khác sử dụng.
6. Mỗi user phải đăng nhập và chỉ quản lý quote của chính mình.
7. Quote hỗ trợ:
   - Nội dung và tác giả.
   - Chọn nhiều thể loại từ danh sách cố định.
   - Upload background từ máy.
   - Upload nhạc từ máy và bật/tắt nhạc.
   - Sửa và xóa quote.
   - Không chọn media thì dùng giao diện mặc định.

## 3. Lịch sử Git đã có

Các commit dưới đây đã được push:

| Ngày | Commit | Nội dung | Branch |
| --- | --- | --- | --- |
| 10/06/2026 17:27 | `11e0513` | Khởi tạo Vue daily quote app | `main` |
| 10/06/2026 17:35 | `73c169c` | Thêm GitHub Actions CI/CD | `dev` |
| 10/06/2026 17:39 | `34e3365` | Sửa quyền deploy GitHub Pages | `dev` |
| 10/06/2026 18:03 | `f56d372` | Chuyển workflow sang chạy thủ công | `dev` |

Trạng thái tại thời điểm cập nhật tài liệu ngày 11/06/2026:

- Local `dev` và `origin/dev` đều đang trỏ tới `f56d372`.
- Phần Supabase, Auth, CRUD, category, background, audio và giao diện mới đang
  là thay đổi chưa commit.
- Vì vậy Git hiện chỉ rollback được chính xác tới các commit phía trên.
- Cần tạo checkpoint commit mới để lưu được trạng thái ứng dụng hiện tại.

## 4. Các bước triển khai

### Bước 1 - Khởi tạo Vue

- Tạo ứng dụng Vue 3 + TypeScript dùng Vite.
- Cấu hình:
  - `npm run dev` để chạy local.
  - `npm run build` để type-check và build production.
  - `npm run preview` để xem production build.
- `vite.config.ts` dùng `base: "./"` để asset hoạt động khi deploy dưới đường
  dẫn repository của GitHub Pages.

Kết quả:

- Trang Today hiển thị quote theo ngày.
- Giao diện responsive cho desktop và mobile.

### Bước 2 - Tạo repository và chiến lược branch

- Repository GitHub được tạo tại `viettuan20dn/MyQuoteToday`.
- `main` giữ phiên bản Vue ban đầu.
- `dev` là branch phát triển và là branch chính để chạy workflow/deploy.
- Remote:

```text
origin https://github.com/viettuan20dn/MyQuoteToday.git
```

### Bước 3 - GitHub Actions thủ công

File: `.github/workflows/ci-cd.yml`

- Trigger duy nhất: `workflow_dispatch`.
- Push code không tự động build hoặc deploy.
- Khi bấm `Run workflow`, có input `deploy`:
  - `true`: build và deploy GitHub Pages.
  - `false`: chỉ build.
- Deploy chỉ chạy khi workflow được chọn trên branch `dev`.
- Node.js 22, `npm ci`, sau đó `npm run build`.
- GitHub Pages cần đặt source là `GitHub Actions` trong repository settings.

### Bước 4 - Admin local và nút test quote

Phiên bản trước Supabase từng dùng dữ liệu local/static để:

- Thêm quote trong Admin.
- Hiển thị quote tại Home.
- Thêm nút `Đổi quote (test)` để kiểm tra nhiều quote trong cùng ngày.

Sau khi chuyển sang Supabase:

- `src/data/quotes.ts` đã bị loại bỏ.
- `src/lib/storage.ts` đã bị loại bỏ.
- Nút `Đổi quote (test)` vẫn được giữ tạm trong `TodayView.vue`.

Nút test không thay đổi quote đã chọn trong database. Nó chỉ đổi state tạm thời
trên trình duyệt và trở về quote theo ngày khi reload.

### Bước 5 - Mở rộng cấu trúc quote

Mỗi quote hiện có:

- `text`: nội dung, bắt buộc.
- `author`: tác giả, không bắt buộc.
- `categories`: danh sách nhiều thể loại.
- `background_path`: file background, không bắt buộc.
- `audio_path`: file nhạc, không bắt buộc.
- `created_at`, `updated_at`.
- `user_id`: chủ sở hữu quote.

Danh sách 10 thể loại:

1. Cuộc sống
2. Động lực
3. Công việc
4. Học tập
5. Tình yêu
6. Gia đình
7. Tình bạn
8. Thành công
9. Chữa lành
10. Phát triển bản thân

Giới hạn media ở frontend:

- Background: JPG, PNG, WebP; tối đa 5 MB.
- Audio: MP3, M4A, WAV; tối đa 15 MB.

### Bước 6 - Tạo Supabase project

Project đang dùng:

```text
Name/ref: qexaeonqmqbzjaktlqkx
URL: https://qexaeonqmqbzjaktlqkx.supabase.co
```

Frontend đọc hai biến:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Local dùng `.env.local`. GitHub Actions hiện đặt hai giá trị này trong `env` của
workflow. Publishable key được phép xuất hiện ở frontend; bảo mật dữ liệu dựa
vào Row Level Security, không dựa vào việc giấu publishable key.

### Bước 7 - Tạo schema, RLS và Storage

Migration:

```text
supabase/migrations/202606110001_create_quotes.sql
```

Migration đã tạo:

- Bảng `public.quotes`.
- Trigger tự cập nhật `updated_at`.
- RLS cho `select`, `insert`, `update`, `delete`.
- Mỗi policy so sánh `auth.uid()` với `user_id`.
- Private bucket `quote-media`.
- Storage policy giới hạn user vào thư mục đầu tiên mang user ID của họ.
- MIME type và kích thước file được giới hạn tại bucket.

Cấu trúc Storage:

```text
quote-media/{user_id}/{quote_id}/background-{timestamp}.{ext}
quote-media/{user_id}/{quote_id}/audio-{timestamp}.{ext}
```

Media được đọc qua signed URL có thời hạn một giờ.

### Bước 8 - Thêm authentication

Các luồng đã triển khai:

- Đăng ký bằng email/mật khẩu.
- Đăng nhập.
- Đăng xuất.
- Quên mật khẩu.
- Đặt mật khẩu mới sau khi mở recovery link.
- Bắt buộc đăng nhập để xem Today và Admin.

Hiện tại:

- Email confirmation đang tắt trong Supabase để đăng ký nhanh.
- User mới được đăng nhập ngay sau khi đăng ký.
- Quên mật khẩu đã có code nhưng email chưa gửi được vì Brevo chưa kích hoạt
  transactional SMTP.

### Bước 9 - CRUD và media

Service chính:

```text
src/lib/quoteService.ts
```

Hành vi:

- Create:
  1. Tạo database row.
  2. Upload media nếu có.
  3. Ghi media path vào row.
  4. Nếu upload/update lỗi, dọn file đã upload và xóa row vừa tạo.
- Read:
  1. Chỉ tải quote của user hiện tại nhờ RLS.
  2. Tạo signed URL cho background và audio.
- Update:
  1. Upload media mới.
  2. Update database.
  3. Xóa media cũ sau khi update thành công.
- Delete:
  1. Xóa database row.
  2. Dọn background và audio trong Storage.

### Bước 10 - Chọn quote theo ngày

File:

```text
src/lib/dailyQuote.ts
```

Cách chọn:

1. Tạo key ngày local dạng `YYYY-MM-DD`.
2. Hash key ngày.
3. Lấy phần dư theo số lượng quote.

Hệ quả:

- Cùng ngày và cùng danh sách quote sẽ luôn ra cùng một quote.
- Nếu thêm hoặc xóa quote trong ngày, số lượng/thứ tự danh sách đổi và quote
  trong ngày có thể đổi.
- Muốn đảm bảo tuyệt đối "không thể đổi quote trong ngày", cần lưu selection
  theo `user_id + date` trong database ở phiên bản sau.

### Bước 11 - Test CRUD end-to-end

Ngày 11/06/2026 đã test:

1. Tạo Supabase Auth test user.
2. Đăng nhập qua ứng dụng.
3. Tạo quote có hai category.
4. Upload PNG background và WAV audio.
5. Kiểm tra Admin hiển thị trạng thái có background/có nhạc.
6. Kiểm tra signed audio URL trả HTTP 200 và đúng MIME `audio/wav`.
7. Sửa nội dung, tác giả và category.
8. Xóa quote qua modal xác nhận.
9. Xác minh database không còn row test.
10. Xác minh Storage không còn file test.

Kết quả:

- CRUD database: pass.
- RLS theo user: pass.
- Upload/read/delete media: pass.
- Audio file truy cập được; autoplay/playback phụ thuộc quyền phát media của
  trình duyệt.
- Test user vẫn còn trong Supabase Auth.

### Bước 12 - Tạo user Gmail thật

Đã tạo MyQuoteToday user:

```text
viettuandn19@gmail.com
```

User này đăng ký và đăng nhập thành công. Do email confirmation đang tắt nên
không có email xác nhận được gửi ở bước đăng ký.

### Bước 13 - Cấu hình Brevo SMTP

Đã thực hiện:

1. Tạo tài khoản Brevo Free.
2. Xác minh email tài khoản.
3. Tạo SMTP key `MyQuoteToday Supabase`.
4. Tạo và xác minh sender:

```text
My Quote Today <viettuandn19@gmail.com>
```

5. Cấu hình Supabase Custom SMTP:

```text
Host: smtp-relay.brevo.com
Port: 587
Sender: My Quote Today <viettuandn19@gmail.com>
Minimum interval per user: 60 seconds
```

6. Supabase báo `Successfully updated settings`.

### Bước 14 - Chẩn đoán lỗi SMTP

Test quên mật khẩu qua ứng dụng trả:

```text
Error sending recovery email
```

Các lớp đã kiểm tra trực tiếp:

- Kết nối SMTP: `220`.
- STARTTLS: `220`.
- Xác thực SMTP: `235 Authentication succeeded`.
- Sender: `250 accepted`.
- Recipient: `250 accepted`.
- Sau khi gửi DATA: bị từ chối với:

```text
502 5.7.0 Your SMTP account is not yet activated.
Please contact us at contact@sendinblue.com to request activation.
```

Kết luận:

- Host, port, username, key, TLS, sender và recipient đều đúng.
- Lỗi nằm ở trạng thái transactional SMTP của tài khoản Brevo.
- Không phải lỗi code Supabase hoặc frontend.

Đã gửi ticket:

- Ticket: `5408889`
- Support ID: `11424780`
- Subject: `Request activation of transactional SMTP`
- Gửi lúc: 11/06/2026 15:25
- Brevo phản hồi lúc: 11/06/2026 16:53
- Trạng thái gần nhất: `Open`, chờ hoàn tất onboarding

Phản hồi của Brevo:

- Tài khoản còn thiếu bước xác minh số điện thoại trong onboarding.
- Sau khi số điện thoại và OTP được xác minh, tài khoản sẽ được validate tự động.
- Link onboarding:
  `https://onboarding.brevo.com/account/register/profile`
- Nếu không nhận được OTP, cần reply ticket với số điện thoại và mã quốc gia.

Trang onboarding hiện hiển thị bước `1/5` và yêu cầu:

- First name.
- Last name.
- Company name.
- Website hoặc xác nhận không có website.
- Các bước sau dự kiến bao gồm xác minh số điện thoại bằng OTP.

Onboarding đã được hoàn tất trong ngày 11/06/2026. Sau đó:

- SMTP chấp nhận email hoàn chỉnh với `250 2.0.0 OK: queued`.
- Email chẩn đoán `MyQuoteToday SMTP diagnostic test` được Brevo đánh dấu
  `Delivered` tới `viettuandn19@gmail.com`.
- Luồng quên mật khẩu của MyQuoteToday trả thành công:
  `Đã gửi hướng dẫn đặt lại mật khẩu. Kiểm tra hộp thư của bạn.`
- Brevo dùng sender fallback
  `viettuandn19@11424780.brevosend.com` khi gửi thay cho địa chỉ Gmail tự do.

Kết luận cập nhật:

- Transactional SMTP đã được kích hoạt.
- Supabase -> Brevo SMTP hoạt động.
- Brevo -> Gmail đã được xác minh bằng email chẩn đoán.
- Cần kiểm tra inbox/spam để xác nhận riêng email recovery và recovery link.

Brevo có thể yêu cầu custom domain. Gmail sender hiện đã verified nhưng không có
DKIM/DMARC riêng, nên deliverability không phù hợp production lâu dài.

## 5. Trạng thái feature hiện tại

| Feature | Trạng thái |
| --- | --- |
| Vue 3 + TypeScript | Hoàn tất |
| Login/register/logout | Hoàn tất |
| Mỗi user có dữ liệu riêng | Hoàn tất |
| CRUD quote | Hoàn tất và đã test |
| Chọn nhiều category | Hoàn tất |
| Upload/remove background | Hoàn tất |
| Upload/remove audio | Hoàn tất |
| Bật/tắt audio | Hoàn tất, phụ thuộc browser playback |
| Quote cố định theo ngày | Hoạt động nếu danh sách không đổi |
| Nút đổi quote test | Đang giữ tạm |
| Manual GitHub Actions | Hoàn tất |
| GitHub Pages workflow | Sẵn sàng, bản Supabase chưa push/deploy |
| Email confirmation | Đang tắt |
| Password recovery | Gửi thành công; chờ xác nhận recovery email trong inbox |
| Public quote không cần login | Chưa làm |
| Automated tests | Chưa có |

## 6. Kiểm tra trạng thái

### Chạy local

```bash
cp .env.example .env.local
npm install
npm run dev
```

Mở:

```text
http://127.0.0.1:5173/
```

### Build production

```bash
npm run build
```

Build gần nhất ngày 11/06/2026 đã pass.

### Kiểm tra Git

```bash
git status --short --branch
git log --oneline --decorate -10
```

### Kiểm tra Supabase

1. Authentication -> Users.
2. Table Editor -> `quotes`.
3. Storage -> `quote-media`.
4. Authentication -> Emails -> SMTP Settings.
5. Logs -> Auth Logs nếu email lỗi.

### Kiểm tra Brevo

1. Senders, Domains & Dedicated IPs -> Senders.
2. SMTP & API -> SMTP.
3. Transactional -> Logs.
4. Support ticket `5408889`.

## 7. Rollback trong Git

### Xem thay đổi trước khi rollback

```bash
git status --short
git diff
git diff --stat
```

Không dùng `git reset --hard` khi chưa backup thay đổi chưa commit.

### Tạo checkpoint trước khi thay đổi lớn

```bash
git add .
git commit -m "Checkpoint: Supabase auth and quote CRUD"
git push origin dev
```

### Quay lại một commit cũ mà vẫn giữ lịch sử

Cách an toàn cho code đã push là tạo revert commit:

```bash
git revert <commit>
git push origin dev
```

### Khôi phục một file từ commit cũ

```bash
git restore --source=<commit> -- path/to/file
```

Sau đó review, commit và push như một thay đổi mới.

### Các mốc có thể quay lại

- `f56d372`: Vue app với manual workflow, trước Supabase/Auth hiện tại.
- `34e3365`: workflow Pages chạy theo push, trước khi chuyển manual.
- `73c169c`: GitHub Actions bản đầu.
- `11e0513`: ứng dụng Vue daily quote ban đầu.

## 8. Rollback Supabase

> Cảnh báo: các bước trong phần này có thể xóa dữ liệu thật.

### Chỉ tắt email SMTP

1. Supabase Dashboard.
2. Authentication -> Emails -> SMTP Settings.
3. Tắt `Enable custom SMTP`.
4. Save changes.

Thao tác này không ảnh hưởng user hoặc quote.

### Chỉ thu hồi Brevo SMTP key

1. Brevo -> SMTP & API -> SMTP.
2. Revoke/delete key `MyQuoteToday Supabase`.
3. Supabase sẽ không gửi được email cho tới khi cấu hình key mới.

### Xóa test user

1. Supabase -> Authentication -> Users.
2. Tìm email test.
3. Xác minh user không có dữ liệu cần giữ.
4. Xóa user.

Do foreign key `on delete cascade`, quote của user sẽ bị xóa. Cần kiểm tra Storage
riêng vì database cascade không tự đảm bảo xóa object trong bucket.

### Gỡ schema quote hoàn toàn

Trước tiên tải xuống dữ liệu và xóa object trong bucket bằng Supabase Dashboard.
Sau đó mới chạy SQL rollback:

```sql
drop policy if exists "Users can read own quote media" on storage.objects;
drop policy if exists "Users can upload own quote media" on storage.objects;
drop policy if exists "Users can update own quote media" on storage.objects;
drop policy if exists "Users can delete own quote media" on storage.objects;

drop table if exists public.quotes cascade;
drop function if exists public.set_updated_at();

delete from storage.buckets where id = 'quote-media';
```

Chỉ chạy đoạn SQL trên khi muốn xóa toàn bộ feature quote khỏi project.

## 9. Rollback GitHub Pages

- Muốn dừng deploy mới: không chạy manual workflow.
- Muốn ngắt website: Repository Settings -> Pages và disable Pages.
- Muốn deploy code cũ:
  1. Tạo branch từ commit cần phục hồi.
  2. Review và merge/revert vào `dev`.
  3. Chạy `Manual build` trên `dev` với `deploy = true`.

Không deploy trực tiếp một commit cũ khi database schema không tương thích với
frontend. Luôn kiểm tra migration và cấu trúc dữ liệu trước.

## 10. Việc cần làm tiếp

1. Kiểm tra recovery email trong inbox/spam và mở link khi cần test đặt lại mật
   khẩu.
2. Cân nhắc mua custom domain và cấu hình SPF/DKIM/DMARC.
3. Tạo checkpoint commit cho toàn bộ thay đổi hiện tại.
4. Push `dev`.
5. Chạy manual workflow để build/deploy.
6. Trước khi public:
   - Xóa nút `Đổi quote (test)`.
   - Bật email confirmation.
   - Thêm automated tests cơ bản.
   - Quyết định có cho public xem quote mà không đăng nhập hay không.

## 11. Nguyên tắc bảo mật

- Không commit `.env.local`.
- Không commit `docs/CREDENTIALS.local.md`.
- Không đưa Brevo SMTP key vào README, issue hoặc commit.
- Nếu secret từng bị lộ trong chat/log, nên rotate sau khi cấu hình ổn định.
- Publishable Supabase key có thể nằm ở frontend, nhưng RLS phải luôn bật.
- Trước khi xóa user, quote hoặc bucket, luôn export dữ liệu cần giữ.
