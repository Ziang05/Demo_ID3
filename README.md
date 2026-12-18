# ID3 Detective

Ứng dụng học ID3 bằng tiếng Việt, chạy hoàn toàn trong trình duyệt. Sáu lĩnh vực, **32 đối tượng mỗi lĩnh vực, tổng 192 đối tượng**. Cả Rookie 8 / Junior 16 / Senior 24 / Master 32 đều có dữ liệu cho tất cả lĩnh vực.

Theo review mới nhất, đã bỏ mục Giới hạn thuật toán và xóa tám đối tượng minh họa có vector trùng nhau không phân biệt được. Bổ sung 60 đối tượng vào sáu dataset hiện có; không đưa các đối tượng đã loại trở lại. Xem [báo cáo mở Master](docs/MASTER_DATA_REVIEW.md).

## Chạy local

Node.js >=22.12, npm; dependency khóa trong `package-lock.json`.

```sh
npm ci
npm run dev
npm test
npm run typecheck
npm run data:check
npm run build
npm run preview
```

Mở URL Vite hiển thị, thường là `http://127.0.0.1:5173/`. Hash routing không cần SPA rewrite. Không có backend, đăng nhập, AI API hoặc thư viện ML.

## Chế độ chơi

- **AI Detective:** chọn lĩnh vực/độ khó, nghĩ thầm một đối tượng trong danh sách vòng chơi, trả lời Có/Không và xác nhận kết quả. Một hồ sơ có ba vòng; mỗi vòng train một lần, answer/undo chỉ đi theo cây đã train.
- **Human Detective:** hệ thống chọn đối tượng, người chơi chọn câu hỏi và tự đoán; điểm Gain so cùng subset hiện tại, best Gain = 0 không chia cho 0.
- **Algorithm Challenge:** cây người chơi hiện ngay từ đầu và cập nhật sau mỗi lần chọn thuộc tính. Node đang xử lý và đường đi được tô nổi bật; bấm node đang chờ để chuyển tới ô chọn tương ứng. Khi hoàn tất mới so sánh với ID3 trên cùng dataset. Tên node ngắn, đường đi tiếng Việt; core giữ ID riêng để quản lý choices/edges.
- **Campaign:** mỗi chặng ba vòng AI, hoàn thành cấp trước để mở cấp tiếp theo trong cùng lĩnh vực. Master có đủ dữ liệu nhưng Campaign vẫn yêu cầu Senior. Master ở màn hình chọn độ khó có thể bắt đầu trực tiếp. Grand Challenge gồm sáu lĩnh vực × ba vòng Rookie.

Phiên, tiến trình và thống kê chỉ nằm trong bộ nhớ tab. Điều hướng giữ trạng thái, reload/đóng tab làm mất tiến trình; không có leaderboard hay multiplayer.

Routes: `/#/`, `/#/worlds`, `/#/worlds/:id/difficulty`, `/#/game`, `/#/human`, `/#/challenge`, `/#/campaign`, `/#/results`, `/#/guide`, `/#/lab`, `/#/tree`, `/#/datasets`. Route cũ `/#/limitations` trả màn hình không tìm thấy.

## Training Lab và dữ liệu

Dataset huấn luyện đầy đủ nằm trên. **Các bước | Suy luận | Cây đang hình thành** chung một section, ba cột trên desktop, xếp dọc trên màn hình nhỏ. Dataset tại node và chi tiết phép tính nằm bên dưới. Play/Pause ghim khi cuộn; Chế độ tập trung dùng toàn viewport. Mở rộng cây cho phép zoom/pan/Fit view; thu nhỏ hoặc Esc quay lại giữ bước hiện tại.

Playback mặc định: chuẩn bị → Entropy → **kiểm tra dừng ở bước 3** → kết quả Gain của tất cả thuộc tính cùng lúc → chọn → chia → đệ quy → hoàn tất. Đệ quy lặp lại các giai đoạn trên từng node. Bật Trace chi tiết để xem mọi event. Previous/Reset/seek không train lại hoặc đọc số liệu tương lai.

Chi tiết phép tính ghi dataset, node/cha/depth, số mẫu và thuộc tính đang xem; công thức và thế số H(S), H(Sᵥ), trọng số từng nhánh, weighted entropy, Gain. Phân biệt thuộc tính đang xem với thuộc tính ID3 đã chọn. Kết quả từ trace, UI không chạy lại thuật toán.

Lab/Explorer/Challenge dùng schema nguồn (8–9 thuộc tính); AI/Human/Campaign dùng câu hỏi Có/Không suy ra từ điều kiện thuộc tính = giá trị. Không thêm ID/nhãn vào feature hoặc câu hỏi đệm. Cây vòng gameplay trong Tree Viewer dùng đúng biểu diễn của vòng đó.

Catalog có sáu dataset gameplay và chín benchmark: Play Tennis, pure, balanced, perfect, tie, multi-value, XOR, empty, empty-branch. Các fixture tổng hợp conflicting/zero-gain/no-features chỉ dùng unit tests tại `tests/fixtures/id3`, không nạp vào ứng dụng.

## Kiến trúc

React/Vite/strict TypeScript; Tailwind/shadcn patterns, Zustand, Motion, Lucide, React Flow + Dagre, Recharts. Theme xanh rừng/lime giữ nguyên. UI visualization lazy load, hash routing dùng browser API.

- `src/core/id3/`: toán học, train/predict, typed trace, traversal và stats thuần TypeScript.
- `src/core/game/`: phiên AI, Human và cây Challenge thủ công.
- `src/core/trace/`: replay prefix và các mốc playback.
- `src/data/game/`: sáu JSON, 32 mẫu/schema; `schema/`, `validation/`, `catalog.ts` quản lý dữ liệu.
- `src/stores/`: game/lab/expansion riêng biệt; `src/features/` và `components/` hiển thị.
- `tests/`: benchmark expected độc lập, test toán/validation/trace/game và browser E2E.
- `scripts/check-datasets.ts`: audit sáu dataset và sinh [QUALITY_REPORT.md](src/data/reports/QUALITY_REPORT.md), `quality.json` có prediction từng đối tượng.

ID3 tính Gain thực; hòa trong 1e-12 theo thứ tự schema, majority hòa theo mã Unicode. Không dừng vì Gain = 0 (XOR vẫn phải học tiếp). Tạo tất cả allowed branches kể cả rỗng. Empty root label=null; empty child dùng majority cha; hết features giữ candidates/ambiguity. Predict dùng majority/fallback khi câu trả lời missing/unseen. ID3 greedy không bảo đảm tối ưu toàn cục.

## Kiểm chứng và dữ kiện

`npm run data:check` chặn dữ liệu thiếu Master, trùng ID/vector, prediction sai hoặc ambiguity/fallback trên các mẫu gameplay. 192/192 prediction trên training dataset không đồng nghĩa xác minh dữ kiện ngoài đời hay đo generalization.

Mẫu cũ và mới là dữ liệu giáo dục tự biên soạn, có `needs-review`, nguồn tham khảo và conventions trong JSON. Cấu hình thiết bị/phương tiện, công thức món ăn, bối cảnh nghề, khí hậu/địa hình đều có giản lược. Nguồn tham khảo không chứng nhận mọi ô. Không dùng dân số/GDP, ID, tên, icon hoặc difficulty làm feature.

Browser tests dùng Playwright; trên Windows có thể đặt `PLAYWRIGHT_CHANNEL=msedge`. Không chạy hai suite E2E hoặc rebuild dist đồng thời. Đã có kiểm tra local desktop/mobile, Firefox/WebKit, axe và 20 browser contexts ở phase trước; không coi đó là thử nghiệm 20 người trên URL public. Build còn warning dependency `react-compiler-runtime` về `use no memo`, không bị ẩn.

## Deployment và lịch sử

Chưa deploy. Cấu hình Vercel và GitHub verification đã chuẩn bị; dùng Vite preset, build `npm run build`, output `dist`, không cần env. Chỉ publish khi được yêu cầu. Xem [checklist](docs/DEPLOYMENT_CHECKLIST.md), [đặc tả hiện tại](PROJECT_SPEC.md), [implementation plan](IMPLEMENTATION_PLAN.md).

Các báo cáo Phase 1–5 và các review trước giữ số liệu/phạm vi của thời điểm thực hiện. Yêu cầu Master và bỏ mục Giới hạn mới nhất thay thế những mô tả cũ về 132/140 mẫu hoặc Master khóa. Hai tài liệu Word nguồn được giữ nguyên.
