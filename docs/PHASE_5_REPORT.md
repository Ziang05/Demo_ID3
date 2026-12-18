# Phase 5 — Finalization & Deployment Preparation

## Review trước phase

Đã đọc lại PROJECT_SPEC.md, implementation plan và toàn bộ đặc tả Word. Phase 4 có 90 unit tests, typecheck/build/data audit đạt. Lượt E2E baseline đầu gặp lỗi artifact vì hai runner dùng chung output directory; đã dừng chạy chồng nhau và đưa toàn bộ regression vào lượt final tuần tự. Không phát hiện blocker thuật toán hoặc dữ liệu mới. Xem `PHASE_4_REVIEW.md`.

## Công việc thực hiện

- Accessibility: thêm axe vào devDependencies để quét WCAG 2 A/AA và 2.1 AA trên routes và game sau khi trả lời. Không tắt rule để bỏ qua lỗi. Đợi transition kết thúc trước khi đo tương phản, tránh đo trạng thái opacity trung gian.
- Sửa contrast thật của các thẻ bị loại: giữ chữ đủ sáng, dùng gạch ngang/viền đứt và accessible label “Đã loại”, thay opacity thấp; giữ palette hiện có.
- Cho vùng cảnh báo validation nhận focus và cuộn bằng bàn phím. Giữ skip link, reduced-motion và các nút điều khiển sẵn có.
- Responsive: kiểm tra đúng heading sau navigation ở 375/768/1280px, trên các route chính; giữ cấu trúc/layout cũ.
- Browser testing: mở rộng projects sang Firefox và WebKit bên cạnh desktop/mobile Chromium. WebKit là engine giả lập, không được gọi là Safari/iPhone vật lý.
- 20 browser contexts: cùng khởi tạo gameplay, chỉ phiên đầu thay tiến trình; 19 phiên khác vẫn giữ trạng thái. Chỉ là kiểm tra production local, không đại diện public CDN hoặc mạng lớp học.
- Performance: giữ lazy loading visualization, bỏ tính Gain thừa tại các lá đã thỏa điều kiện dừng trong cây thủ công; không đổi thuật toán chia, predictions hoặc thống kê. Script `npm run build:report` xuất raw/gzip bytes vào `artifacts/build-report.json`.
- Deployment: `vercel.json` cấu hình Vite/build/dist; hash routing không cần rewrite. Workflow GitHub chỉ kiểm tra, không deploy. Checklist public access, 20 thiết bị thật và QR sau khi có URL production tại `DEPLOYMENT_CHECKLIST.md`.

## Files

Mới: `vercel.json`, `.github/workflows/verify.yml`, `scripts/report-build.mjs`, `tests/e2e/finalization.spec.ts`, `docs/PHASE_4_REVIEW.md`, `docs/PHASE_5_REPORT.md`, `docs/DEPLOYMENT_CHECKLIST.md`.

Cập nhật: `playwright.config.ts`, `package.json`/lockfile (axe dev-only và script report), `src/styles/index.css`, `src/features/game/game-arena.tsx`, `src/features/dataset/dataset-explorer.tsx`, `src/core/game/challenge.ts` (bỏ phép tính ở lá), README/PROJECT_SPEC/IMPLEMENTATION_PLAN. Không viết lại ID3 engine, game modes hoặc datasets.

## Kết quả kiểm tra cuối

- `npm test`: **90/90 pass**, 5 files. `npm run typecheck`, production build và dataset audit đạt.
- Suite mở rộng gồm 36 trường hợp theo bốn cấu hình: desktop Chromium/Edge, mobile Chromium giả lập, Firefox và WebKit. Bài 20 contexts chỉ chạy một lần trên desktop Chromium; ba bản lặp ở các cấu hình khác được skip có chủ đích, không phải lỗi bị bỏ qua.
- Lượt đầy đủ: **32 pass, 1 fail, 3 skip**. Lỗi duy nhất là Tab tới skip link trên WebKit. Kiểm tra tối giản xác nhận WebKit không đưa link thường vào vòng Tab mặc định; thêm `tabIndex={0}` vào skip link để hỗ trợ rõ ràng. Không đổi phím hay bỏ kiểm tra để né lỗi.
- Sau sửa, chạy lại ca keyboard trên cả bốn cấu hình: **4/4 pass** trên bản production. Như vậy **33 ca browser khác nhau đã đạt qua các lượt kiểm tra**, ba bản lặp concurrency không chạy. Không ghi là một lượt 36/36 pass.
- Axe quét các routes và game đã trả lời: không còn violations thuộc các tags WCAG đã chọn, trên cả bốn cấu hình. Responsive/reduced-motion ở 375/768/1280px đạt. 20 browser contexts khởi tạo đồng thời và giữ tiến trình riêng đạt (production local).
- Kiểm tra bổ sung Challenge hoàn tất, gồm hai cây: axe không báo violations và không tràn ngang ở 375px. Đây là kiểm tra browser bổ sung local, không thay thế đánh giá accessibility thủ công.
- Giữ các visualization lazy-loaded; bundle entry khoảng 494 KB raw / 145 KB gzip theo script Node. Kích thước chính xác theo build ở `artifacts/build-report.json`; không coi đây là đo hiệu năng trên điện thoại thật.

## Giới hạn nghiệm thu còn lại

Automated axe chỉ kiểm tra lỗi có thể tự phát hiện, không chứng nhận đầy đủ WCAG. Chưa có kiểm thử người dùng screen reader/thực tế thiết bị. Cảnh báo `use no memo` từ dependency vẫn được ghi nhận, không bị tắt. Dữ liệu cần review từng ô; session vẫn mất khi reload theo thiết kế đã thống nhất.

Chưa tự deploy, chưa có URL production/QR, chưa chạy GitHub workflow thật và chưa kiểm thử 20 người trên Vercel. Đây là các bước cần thực hiện sau khi người dùng yêu cầu publish; không đánh dấu là đã kiểm chứng. Kết quả kiểm tra cuối được ghi trong IMPLEMENTATION_PLAN.md.
