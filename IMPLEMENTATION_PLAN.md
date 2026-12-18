# Implementation plan

## Review hiện tại — 192 đối tượng và Master sáu lĩnh vực

Yêu cầu mới nhất thay các quy tắc lịch sử bên dưới về 132/140 mẫu và tám mẫu giới hạn riêng. Đã xóa mục/route/catalog/dữ liệu Giới hạn, bổ sung 60 đối tượng để mỗi lĩnh vực 32 mẫu, giữ các mẫu trùng không phân biệt được ngoài ứng dụng. Ba fixture mâu thuẫn tổng hợp chỉ còn trong unit tests.

- [x] Sáu JSON có 32 mẫu, giữ schema nguồn, bổ sung allowed values và provenance/conventions, không dùng định danh làm feature.
- [x] Master trực tiếp có đủ dữ liệu ở cả sáu lĩnh vực; Campaign giữ prerequisite Senior.
- [x] Gỡ navigation/route/catalog/registry/report Giới hạn, sửa world counts và tài liệu hiện tại.
- [x] Audit 192/192 prediction đúng, không duplicate/conflict/ambiguity/fallback; guard thiếu dữ liệu và guard ambiguity không bỏ.
- [x] Tối ưu snapshot trace theo NodeContext contract để không nhân bản evaluations cho Master; không đổi ID3.
- [x] 114/114 unit tests, typecheck/data audit đạt; core assertions chạy riêng 38/38 đạt.
- [x] Full browser regression 53 pass/3 skip có chủ đích trên bốn cấu hình; Master, 20 contexts local, axe/responsive và regression các chế độ đều đạt. Production build cuối đạt. Cập nhật `docs/MASTER_DATA_REVIEW.md`; dừng review, không deploy.

Các mục phase/review bên dưới là lịch sử triển khai; README và PROJECT_SPEC phản ánh phạm vi hiện tại.

## Phase 1 — Foundation, Dataset & ID3 Engine

- [x] Khởi tạo React/Vite/strict TypeScript/Vitest, shell trạng thái tối thiểu.
- [x] Schema + 6 JSON game datasets (30/22/24/18/20/18), 8 mẫu giới hạn riêng theo yêu cầu review, provenance, conventions.
- [x] Benchmark Play Tennis 14 dòng và 11 edge cases, expected độc lập.
- [x] Validator có issue code/severity/sample IDs, không tự sửa.
- [x] Entropy, partitions, weighted entropy, gain, selection, train, predict, traversal, stats.
- [x] Typed execution trace, metadata đủ cho debugger/node inspector phase sau.
- [x] Unit tests và audit tất cả mẫu; báo cáo chất lượng Markdown + JSON.
- [x] Test, typecheck, build; README; dừng review.

### Kết quả nghiệm thu kỹ thuật — 2026-12-17

Nghiệm thu ban đầu: `npm test` 54/54 tests, 2 files pass; typecheck/build/data audit pass. Entropy chuẩn hóa zero; kiểm tra hồi quy UTF-8 tránh mất dấu tiếng Việt khi sinh JSON.

Production preview smoke check: HTML `/` và JavaScript bundle trả HTTP 200, có root mount. Preview server đã dừng sau kiểm tra. Đây không phải kiểm thử render bằng trình duyệt.

Sau yêu cầu review: gameplay chỉ dùng 132 mẫu (30/22/24/18/20/18), chuyển nguyên trạng 8 mẫu trong bốn cặp trùng vector sang `src/data/limitations/`, registry riêng. Không xóa mẫu khỏi dự án hay thêm thuộc tính để ép phân biệt. Cả 140 mẫu giữ needs-review; structural pass không xác minh kiến thức. `QUALITY_REPORT.md`/`quality.json` chỉ báo gameplay; `LIMITATIONS_REPORT.md`/`limitations.json` dành riêng ví dụ giới hạn.

- [x] Tách dataset/registry/tài liệu minh họa giới hạn hoàn toàn khỏi gameplay.
- [x] Audit chặn conflict/ambiguity/fallback trong gameplay và chặn sample IDs trùng giữa hai bộ.
- [x] Kiểm thử từng cặp: cùng vector, root entropy 1, gain 0, no-features, candidates/ambiguity.
- [x] Xác nhận lại: 59/59 tests pass; typecheck, production build, audit gameplay và audit giới hạn đều pass. Gameplay 132/132 prediction đúng, không ambiguity/fallback/conflict; bộ giới hạn giữ đủ 8 mẫu và 4 conflict groups dự kiến.

Các nhóm file tạo mới: project config/lockfile/entry; `PROJECT_SPEC.md`, `IMPLEMENTATION_PLAN.md`, `README.md`; `src/core/id3/*`; `src/data/schema/*`, `game/*`, `benchmarks/*`, `validation/*`, `reports/*`; `scripts/check-datasets.ts`; `tests/*`. Hai file Word gốc giữ nguyên. Các UI dependencies hoãn cài đến phase có sử dụng.

Tại thời điểm kết thúc Phase 1: chưa kiểm chứng dữ kiện từng ô, browser rendering/responsive/keyboard/game UI, 20 phiên và deploy; chưa có gameplay/store/persistence/routing/visualization. Tiến độ sau review được ghi tại mục Phase 2 bên dưới.

## Phase 2 — Core Game & UI Foundation (hoàn thành, chờ review)

Design system với Tailwind/shadcn; App Shell/routes; Home, World/Difficulty Selection, AI Detective, session/round/results. Cài UI dependencies khi dùng. Acceptance: mọi tương tác thật; prediction đi cây đã train, phiên độc lập; test game logic.

- [x] Tailwind v4/theme tokens, Button theo mẫu shadcn/ui Radix/CVA và Card, Lucide, Motion có reduced motion.
- [x] App Shell, Home, hash routes/direct navigation/404, guide và trạng thái chưa có session.
- [x] World Selection dùng đúng 6 gameplay domains / 132 mẫu; Difficulty Selection khóa cấp thiếu mẫu.
- [x] Game Engine độc lập UI, chọn subset hợp lệ, train một lần/vòng; answer/undo chỉ duyệt cây có sẵn.
- [x] AI Detective: chuẩn bị/chọn thầm đối tượng, các câu hỏi thực, candidates, feature reference, conventions/sources, prediction trace và metadata algorithm panel.
- [x] Xác nhận đúng/chưa đúng, ba vòng cùng lĩnh vực/độ khó, Results, replay/đổi lĩnh vực.
- [x] Zustand giữ phiên riêng từng tab; navigation giữ session, reload mất session đã ghi rõ trong guide/README.
- [x] 72 unit tests pass; bổ sung game logic, difficulty, subsets, undo/no retrain, confirmation guards, progression và mọi mẫu trong các mức mở.
- [x] Browser E2E trên production build: 6/6 pass. Xác nhận desktop 1440px/Pixel 7 emulation; thêm kiểm tra world selection không tràn ngang ở 375/768/1280px. Direct routes, undo, ba vòng/replay, cấp khóa, hai tab riêng, mobile algorithm panel và keyboard skip link đều pass.

Nghiệm thu Phase 2: 72/72 unit tests, 6/6 browser E2E trên production build qua Microsoft Edge (Chromium), typecheck/build và audit hai bộ dữ liệu đều pass. Đã xem ảnh Home/Arena desktop/mobile và chỉnh contrast/cỡ chữ. Không có lỗi còn tồn tại trong các kiểm tra đã chạy. Ảnh kiểm tra nằm tại `artifacts/screenshots/` (không commit).

Giới hạn đã ghi rõ trong sản phẩm/README: session mất khi reload/đóng tab. Chưa kiểm chứng Safari/Firefox, điện thoại vật lý, 20 người truy cập cùng lúc, accessibility toàn diện hoặc dữ kiện thực tế từng ô. Các phần này không được coi là đã nghiệm thu trong Phase 2. Dừng để người dùng review; không chuyển Phase 3 khi chưa được đồng ý.

File tạo mới: `src/app/*`, `src/components/{ui,layout}/*`, `src/core/game/session.ts`, `src/features/{game,results}/*`, `src/stores/game-store.ts`, `src/lib/utils.ts`, `src/styles/index.css`, `public/favicon.svg`, `components.json`, `playwright.config.ts`, `tests/game.test.ts`, `tests/e2e/game.spec.ts`. Cập nhật main/index, Vite/TypeScript/package/lockfile/gitignore và ba tài liệu chính. Không sửa engine ID3 hay dữ liệu game/limitations.

Playwright là dev dependency bổ sung có mục đích kiểm thử UI trên browser; production chỉ thêm các thư viện UI/state/animation đã dự kiến và utilities của shadcn. React Flow/Dagre/Recharts hoãn tới phase có sử dụng. Chưa triển khai Training Lab/debugger/tree visualization/Human Detective/Challenge/Campaign; chưa deploy.

## Phase 3 — Algorithm Visualization (hoàn thành, chờ review)

Training Lab, debugger step/back/play/pause/reset/speed, entropy/gain/partitions, call stack, React Flow/Dagre, node inspector, Dataset Explorer; mục Giới hạn thuật toán riêng sử dụng `limitationDatasets`, không trộn vào gameplay. Acceptance: cùng trace index, không số liệu giả; zoom/pan/fit và highlight đúng.

Review trước triển khai: xem `docs/PHASE_2_REVIEW.md`; 72 unit tests, 6 browser E2E, typecheck/build/data audit đều đạt. Không có lỗi chặn chuyển phase.

- [x] Catalog read-only: gameplay, benchmarks, limitations riêng.
- [x] Trace projection thuần, không đọc số liệu/nút tương lai; playback store độc lập game.
- [x] Lab: Previous/Next/Play/Pause/Reset/Speed/Progress, pseudocode/log/stack/dataset/công thức/partitions/ranking cùng index.
- [x] React Flow + Dagre, zoom/pan/fit, inspect node, highlight training/prediction path.
- [x] Dataset Explorer và mục Giới hạn thuật toán riêng; không CSV editing.
- [x] Tests projection/playback và browser E2E, regression gameplay, typecheck/build/audit; dừng review.

Nghiệm thu: **84/84 unit tests**, **10/10 production browser E2E**, typecheck/build và data audit pass. Đã kiểm tra zoom/pan/Fit view và ảnh desktop/mobile. Xử lý selector radar trùng với React Flow và cập nhật Fit View padding theo API hiện hành. ID3 engine, game engine và dữ liệu không thay đổi; gameplay và design system được giữ.

Chi tiết acceptance mapping, files và giới hạn: `docs/PHASE_3_REPORT.md`. Build còn warning directive `use no memo` trong dependency `react-compiler-runtime`, không bị ẩn/tắt. Chưa kiểm thử thiết bị vật lý/Safari/Firefox/20 người đồng thời; dữ kiện từng ô còn needs-review; trạng thái vẫn trong bộ nhớ tab. Không có lỗi chặn trong bộ kiểm tra đã chạy. **Dừng tại Phase 3 để người dùng review; chưa bắt đầu Phase 4.**

## Phase 4 — Game Expansion (hoàn thành, chờ review)

Human Detective, Challenge, Campaign >=3 vòng; cấp độ 8/16/24/32 chỉ khi đủ mẫu, thống kê và progression. Acceptance: gain so sánh cùng subset, xử lý best gain=0, so sánh cây cùng dữ liệu.

- [x] Review Phase 3: 84 unit tests, 10 browser E2E, typecheck/build pass; không có blocker mới.
- [x] Human Detective, scoring cùng subset, zero-Gain guard, chọn câu hỏi/đoán thật.
- [x] Algorithm Challenge, frontier và manual feature choice, so sánh thống kê/cây/training predictions cùng dataset.
- [x] Campaign ba vòng/chặng, unlock cấp trước/đủ mẫu, Grand Challenge nhiều lĩnh vực, thống kê riêng tab.
- [x] 90 unit tests và typecheck pass; không sửa engine/datasets hoặc thêm dependency.
- [x] Production E2E **12/12 pass** (desktop/mobile Chromium qua Edge), bao gồm toàn bộ regression Phase 2/3 và chế độ mới. Typecheck/build/data audit pass; 90/90 unit tests. Đã kiểm tra ảnh UI local. Chi tiết files/giới hạn: `docs/PHASE_4_REPORT.md`.

Không có lỗi chặn trong các kiểm tra đã chạy. Còn warning dependency `use no memo`, dữ liệu needs-review, session/progress mất khi reload; chưa kiểm thử thiết bị vật lý/Safari/Firefox/20 người đồng thời. **Dừng sau Phase 4, chưa bắt đầu Phase 5 và chưa deploy.**

## Phase 5 — Finalization (hoàn tất phần kỹ thuật, chờ review; chưa deploy)

Responsive, accessibility, browser/performance, kiểm thử 20 phiên độc lập, hướng dẫn GitHub/Vercel và SPA config, production build. Deploy chỉ khi được yêu cầu.

- [x] Đọc lại đặc tả/review Phase 4; 90 unit tests/typecheck/data audit đạt, chạy lại browser suite tuần tự để tránh xung đột artifact.
- [x] Accessibility fixes: thẻ bị loại đủ contrast và label; validation list keyboard focus; không đổi design tokens.
- [x] Bổ sung axe dev-only, Firefox/WebKit, responsive 375/768/1280 và test 20 contexts local.
- [x] Performance: giữ lazy chunks, bỏ Gain ở lá terminal cây thủ công, script raw/gzip report.
- [x] Chuẩn bị vercel.json, GitHub verification workflow, README và deployment/demo checklist; không tự publish.
- [x] 90 unit tests/typecheck/build/data audit đạt. Suite browser đầy đủ 32 pass/1 lỗi focus WebKit/3 skip bản lặp concurrency; đã sửa tabindex skip link và chạy lại keyboard trên cả bốn cấu hình, 4/4 pass. Tổng 33 ca khác nhau đạt qua các lượt; không tuyên bố một lượt 36/36. Axe/responsive/reduced motion đạt cả bốn cấu hình; 20 contexts local độc lập đạt.
- [ ] Sau khi được yêu cầu publish: kiểm chứng public Vercel URL, 20 thiết bị/người thật và QR từ URL thật. Không coi local test là nghiệm thu production.

Đã bổ sung kiểm tra Challenge hoàn tất trên browser: axe không có violations và không tràn ngang 375px. Warning dependency `use no memo` vẫn được ghi nhận; không có lỗi chức năng chặn còn tồn tại trong các kiểm tra đã chạy. Danh sách file và phạm vi kiểm chứng tại `docs/PHASE_5_REPORT.md`. **Dừng để review, không tự deploy.**

## Điều chỉnh sau review — Lab tóm tắt và gameplay Có/Không

- [x] Lab mặc định chỉ phát các mốc quyết định; Gain các thuộc tính xuất hiện đồng thời. Giữ trace gốc và chế độ chi tiết, back/reset/seek/play không train lại.
- [x] Gameplay AI/Human/Campaign đổi sang điều kiện Có/Không từ dữ kiện hiện có; giữ nguyên đối tượng, schema nguồn, core ID3 và bộ giới hạn riêng. Không ép số câu hỏi.
- [x] Thẻ tham chiếu đối tượng hiển thị thuộc tính gốc; Challenge/Lab/Explorer tiếp tục dùng schema gốc, cây vòng chơi dùng schema thực tế của vòng.
- [x] Audit mới ghi thống kê Có/Không và số mốc Lab, kiểm tra 132/132 mẫu nhận diện đúng, không ambiguity/fallback.
- [x] 98/98 unit tests, typecheck/build/data audit đạt. Lượt browser cuối: 37 pass / 3 skip có chủ đích trên Chromium desktop/mobile, Firefox và WebKit. Cập nhật `docs/LAB_GAMEPLAY_REVIEW.md`; dừng review, chưa deploy.

## Lưu ý phạm vi

## Review Algorithm Challenge — hiển thị node

- [x] Review live tree: cây có ngay khi bắt đầu, cập nhật từng lựa chọn, highlight node/path, click pending node để focus ô chọn; pending không bị hiển thị như lá hoàn tất. Giữ baseline/so sánh sau khi hết frontier.

- [x] Sửa đường dẫn URL-encoded bị lộ ra lịch sử/frontier/cây/inspector, dùng tên node ngắn và đường đi tiếng Việt từ cấu trúc cây.
- [x] Giới hạn nội dung ô cây theo kích thước Dagre, giữ nguyên ID nội bộ và logic Challenge/ID3.
- [x] 99/99 unit tests, typecheck/build, 4/4 browser expansion và 1/1 Lab debugger regression đạt; xem `docs/CHALLENGE_DISPLAY_FIX.md`. Dừng review.

### Review bố cục Training Lab

- [x] Chi tiết Gain: ngữ cảnh node/thuộc tính, công thức tổng quát và bốn bước thế số với kết quả từng nhánh/nhãn; selector và dữ liệu cập nhật theo node.

- [x] Đưa cây lên cùng hàng với Các bước và Suy luận trên desktop cho cả chế độ thường/tập trung; giữ mở rộng cây và responsive.

- [x] Review mới nhất: gom ba phần chung section và thêm mở rộng/thu nhỏ riêng cây, tự fit theo kích thước, giữ bước và focus.

- [x] Ghim playback trên toàn Lab; thêm chế độ tập trung toàn viewport, Gain hai cột, Esc/khôi phục focus và fit cây khi đổi chế độ.

- [x] Thêm section bảng dataset huấn luyện đầy đủ trước Các bước + Suy luận, thay bảng nguồn thu gọn; dataset node dưới cây vẫn riêng.

- [x] Theo review mới nhất, tách section Các bước + Suy luận và section Cây đang hình thành riêng; dataset node vẫn nằm ngay sau cây. Không đổi playback/engine.

- [x] Đưa kiểm tra điều kiện dừng lên bước 3; trace ghi nhận kết quả kiểm tra ở mọi node trước Gain hoặc tạo lá, không thay đổi kết quả train/predict.

- [x] Review playback tiếp theo: bỏ nhảy thẳng bước 1 → 5, tách đủ các giai đoạn và chỉ gom toàn bộ Gain tại mỗi node; Animal 161 mốc. Unit tests đối chiếu Gain đầy đủ trước selection và cây/stats cuối.

- [x] Gom tám bước, suy luận và cây trong cùng section; tô đậm bước theo event thực.
- [x] Dataset nguồn phía trên; dataset node và chi tiết phép tính/inspector/log phía dưới. Responsive không thay design tokens hoặc engine.
- [x] 98/98 unit tests, typecheck/build/data audit và 20/20 browser tests liên quan trên bốn cấu hình đạt. Kết quả tại `docs/LAB_LAYOUT_REVIEW.md`; dừng review, chưa deploy.

Prompt mới yêu cầu toàn bộ 6 lĩnh vực trong Phase 1 thay cho mục tiêu 4 lĩnh vực Phase 2 / 6 lĩnh vực Phase 4 của spec gốc. Không thực hiện game flow, design system hay debugger UI trong Phase 1. Không có Git repository ban đầu; không tự kết nối GitHub hay publish.
