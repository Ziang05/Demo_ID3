# Phase 3 — Kết quả nghiệm thu

Phase 2 đã được kiểm tra lại trước khi chuyển phase: 72 unit tests, 6 browser E2E, build/typecheck và audit đều đạt; xem `PHASE_2_REVIEW.md`.

## Acceptance criteria

| Yêu cầu | Kết quả |
| --- | --- |
| Training Lab và debugger | Next/Previous/Play/Pause/Reset/Speed/slider hoạt động; không train lại khi replay |
| Đồng bộ cùng execution step | Pseudocode, dataset, log, call stack, terms, evaluations và cây chiếu từ cùng trace prefix |
| Không rò rỉ trạng thái tương lai | Unit tests kiểm tra mọi prefix, số nút/attributes đã xuất hiện, chọn feature đúng thời điểm, stats chỉ ở completion |
| Entropy/Gain/partitions | Có công thức thay số, distribution, chart/ranking, weighted entropy và chi tiết từng subset; Play Tennis H=0.9402859586706311, outlook IG=0.24674981977443933 khớp expected độc lập |
| Cây động và Inspector | React Flow/Dagre; zoom/pan/Fit view; context/distribution/evaluations/children/stop reason của từng nút; không đọc cây tương lai trong Lab |
| Prediction visualization | Game Arena và Tree Viewer dùng cây đã train, highlight path khớp số prediction steps; gameplay regression pass |
| Dataset Explorer | Read-only schema/allowed values/sample search/validation/provenance; filter không thay tập train |
| Mục giới hạn riêng | 4 cặp/8 mẫu tách khỏi gameplay; xem no-features/candidates/ambiguity; có đối chiếu XOR |
| Giữ phiên và phạm vi | Store Lab độc lập game; không sửa ID3 engine/game engine/datasets; không làm Phase 4/deploy |

## Kiểm tra đã chạy

- `npm test`: **84/84**, 4 files pass.
- `npm run typecheck`: pass.
- `npm run test:e2e`: chạy `npm run build` rồi Playwright; **10/10** pass trên production build, Microsoft Edge Chromium, desktop 1440px và Pixel 7 emulation. Bao gồm 6 regression tests từ Phase 2 và 4 kiểm tra visualization trên hai viewport.
- `npm run data:check`: pass; 132/132 gameplay predictions đúng, không conflict/ambiguity/fallback; bộ limitations giữ 4 conflict groups dự kiến.
- Đã xem ảnh desktop/mobile trong `artifacts/screenshots/`. Kiểm tra trình duyệt bổ sung xác nhận zoom/pan thay đổi viewport và thanh điều khiển nằm trong canvas. Các ảnh là artifacts local, không commit.

Trong lúc tích hợp đã xử lý xung đột selector `.vertical`/`.horizontal` của radar Home với React Flow Controls: chỉ giới hạn selector vào `.radar-cross`, giữ nguyên hình Home. Fit View dùng padding phần trăm theo API React Flow hiện hành. Không tắt check hoặc sửa dependency để bỏ qua vấn đề.

## Files

Tạo mới:

- `src/core/trace/replay.ts`, `src/stores/lab-store.ts`, `src/data/catalog.ts`.
- `src/features/training-lab/{training-lab,calculation-panels}.tsx`.
- `src/features/decision-tree/{tree-graph,node-inspector,tree-viewer,game-tree}.tsx`.
- `src/features/dataset/{dataset-controls,sample-table,dataset-explorer}.tsx`.
- `src/styles/visualization.css`, `tests/replay.test.ts`, `tests/e2e/visualization.spec.ts`.
- `docs/PHASE_2_REVIEW.md`, `docs/PHASE_3_REPORT.md`.

Cập nhật: app routes/lazy loading, App Shell navigation, Game Arena lazy tree, `src/main.tsx`, radar CSS selector, E2E gameplay path assertion, package/lockfile, README/PROJECT_SPEC/IMPLEMENTATION_PLAN và README của bộ limitations. Chỉ thêm ba dependency đã nằm trong stack: `@xyflow/react`, `@dagrejs/dagre`, `recharts`.

## Vấn đề và giới hạn còn lại

- Build còn warning `MODULE_LEVEL_DIRECTIVE` từ `react-compiler-runtime` về `use no memo`; build và browser tests thành công. Warning không bị ẩn/tắt.
- Chưa xác minh dữ kiện thực tế từng ô; structural pass không chứng minh tính đúng ngoài đời hoặc generalization.
- Game session và playback state nằm trong bộ nhớ tab; reload/đóng tab mất trạng thái.
- Chưa kiểm thử Safari/Firefox, điện thoại vật lý, accessibility toàn diện, 20 người đồng thời hoặc production Vercel. Không báo các mục này là đã nghiệm thu.
- Không phát hiện lỗi chức năng còn tồn tại trong các kiểm tra đã chạy. Dừng sau Phase 3 để review; Phase 4 chưa bắt đầu.
