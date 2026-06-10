# My Quote Today

Website cá nhân hiển thị đúng một quote cho mỗi ngày, viết bằng Vue 3 + Vite + TypeScript.

## Chạy local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Build output nằm trong `dist/`, phù hợp để deploy lên GitHub Pages.

## CI/CD

Workflow GitHub Actions nằm ở `.github/workflows/ci-cd.yml`.

- Workflow không tự chạy khi push code.
- Khi cần build/deploy, vào GitHub `Actions -> Manual build -> Run workflow`.
- Chọn branch `dev`.
- Input `deploy` mặc định là `true`, build xong sẽ deploy `dist/` lên GitHub Pages.
- Nếu chạy workflow trên branch khác `dev`, workflow chỉ build và bỏ qua deploy.

Trong GitHub repository, vào `Settings -> Pages -> Build and deployment` và chọn source là `GitHub Actions`.

## Dữ liệu hiện tại

- Quote mặc định nằm trong `src/data/quotes.ts`.
- Trang admin `#/admin` hiện lưu quote vào `localStorage` của browser.
- Quote thêm trong admin sẽ tham gia vòng chọn từ ngày local tiếp theo, để quote hôm nay không bị đổi ngay.
- Vì chưa dùng backend, quote thêm qua admin chưa đồng bộ sang người xem khác hoặc thiết bị khác.

Khi cần public thật và có admin bảo mật, bước tiếp theo hợp lý là thêm Supabase hoặc backend tương đương.

## Thêm quote mặc định bằng code

Sửa file `src/data/quotes.ts`, thêm object mới vào mảng `seedQuotes`:

```js
{
  id: "quote-id-ngan-gon",
  text: "Quote của bạn ở đây.",
  author: "Nguồn hoặc ghi chú"
}
```

Trang dùng ngày local của trình duyệt để chọn quote. Trong cùng một ngày, reload trang vẫn giữ nguyên quote và không có nút đổi quote khác ở public view.
