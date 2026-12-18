# Chuẩn bị buổi demo và deployment

## Local / trước khi push

Chạy `npm ci`, `npm test`, `npm run typecheck`, `npm run data:check`, `npm run test:e2e`. Lệnh cuối build production rồi kiểm thử. Cài browser bằng `npx playwright install chromium firefox webkit`; PowerShell có thể chọn Edge cho hai project Chromium bằng `$env:PLAYWRIGHT_CHANNEL='msedge'`.

`vercel.json` dùng Vite / `npm run build` / `dist`; hash routes không cần SPA rewrite. `.github/workflows/verify.yml` kiểm tra khi push/PR, không deploy. Workflow mới chỉ chuẩn bị, chưa chạy trên GitHub.

## Khi người dùng yêu cầu publish

1. Push repository và lockfile lên GitHub, chọn branch production `main`.
2. Import vào Vercel, Node 22.x phù hợp engines, không env variables. Kiểm tra Vite preset/build/dist khớp `vercel.json`.
3. Bật public production access; mở URL bằng cửa sổ riêng tư để xác nhận không yêu cầu đăng nhập.
4. Thử direct URL `/#/game`, `/#/lab`, `/#/human`, `/#/challenge`, `/#/campaign`; game chưa có session phải báo empty state. Kiểm tra font fallback khi Google Fonts không truy cập được.
5. Thử khoảng 20 người/thiết bị thực trên URL public. Bài test local 20 browser contexts chỉ chứng minh hoạt động client độc lập, không chứng minh năng lực đường mạng/CDN hoặc trải nghiệm thiết bị thực.
6. Tạo QR từ URL production thật sau khi đã publish và xác nhận public. Chưa có URL production nên chưa tạo QR giả.

## Kịch bản trình bày

AI Detective: chọn Rookie rồi Master (32 đối tượng), chọn thầm đối tượng theo feature reference, trả lời, xem path. Kiểm tra Master có dữ liệu ở cả sáu lĩnh vực. Lab Play Tennis: xem H=0.940286 và outlook Gain=0.246750; Previous/Reset phải loại bỏ trạng thái tương lai; XOR vẫn học được khi Gain đầu bằng 0. Human: chọn câu hỏi và xem Gain cùng subset. Challenge: hoàn tất frontier rồi so hai cây. Campaign: ba vòng đúng để ghi nhận chặng và mở cấp, Master vẫn yêu cầu Senior. Mục Giới hạn đã gỡ khỏi app.

Tiến trình trong bộ nhớ tab, reload sẽ mất. 192 mẫu gameplay là dữ liệu tự biên soạn cần kiểm chứng từng ô; không trình bày training accuracy như độ chính xác trên dữ liệu chưa thấy.

Tài liệu tham khảo: [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing). Không có thay đổi tài khoản hay deployment nào được tự thực hiện.
