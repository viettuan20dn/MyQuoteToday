# My Quote Today

Ứng dụng Vue 3 + TypeScript hiển thị một quote cố định mỗi ngày. Mỗi tài khoản tự quản lý quote, thể loại, background và nhạc của riêng mình qua Supabase.

## Chạy local

```bash
cp .env.example .env.local
npm install
npm run dev
```

Điền Supabase project URL và publishable key trong `.env.local`.

## Supabase

Schema nằm tại:

```text
supabase/migrations/202606110001_create_quotes.sql
```

Migration tạo:

- Bảng `public.quotes` với RLS theo `auth.uid()`.
- Bucket riêng tư `quote-media`.
- Policy chỉ cho user đọc, thêm, sửa và xóa dữ liệu trong thư mục của chính họ.

Email confirmation đang tắt để đăng ký nhanh. Chức năng quên mật khẩu cần cấu hình custom SMTP trước khi public cho nhiều người dùng.

## Build

```bash
npm run build
```

Output nằm trong `dist/`.

## Manual CI/CD

Workflow nằm tại `.github/workflows/ci-cd.yml` và chỉ chạy khi bấm thủ công:

1. Vào `Actions -> Manual build -> Run workflow`.
2. Chọn branch `dev`.
3. Giữ `deploy = true` để deploy lên GitHub Pages.

Push code không tự kích hoạt build. Workflow chỉ deploy GitHub Pages khi chạy trên branch `dev`.

Trong repository, vào `Settings -> Pages -> Build and deployment` và chọn source `GitHub Actions`.
