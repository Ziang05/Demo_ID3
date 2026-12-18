# ID3 Detective — đặc tả hiện tại

Nguồn gốc: `Prompt.docx`, `ID3_Detective_Project_Spec.docx`. Yêu cầu review mới nhất của người dùng được ưu tiên; báo cáo các phase trước là lịch sử, không thay thế trạng thái hiện tại dưới đây.

## Phạm vi

- Client-only, React/Vite/strict TypeScript; không backend/database/login, AI API, ML library, multiplayer hay tự deploy.
- Sáu lĩnh vực **Animal / Technology / Food / Transportation / Career / Geography**, mỗi lĩnh vực 32 đối tượng, tổng **192**.
- Đã loại mục Giới hạn thuật toán, route/navigation/catalog/registry và tám đối tượng thật thuộc bốn cặp trùng vector không phân biệt được. Không đưa lại các mẫu đó để đủ Master. Bổ sung 60 đối tượng mới (2/10/8/14/12/14).
- Rookie 8, Junior 16, Senior 24, Master 32 có dữ liệu cho cả sáu lĩnh vực. Campaign vẫn yêu cầu hoàn thành cấp trước; không nới điều kiện hoàn thành hoặc mặc định kết quả đúng.

## Kiến trúc và Design System

React + Vite + strict TypeScript, Tailwind/shadcn patterns, Zustand, Motion, Lucide, React Flow/Dagre, Recharts. UI tiếng Việt, nền #101C18, surface #1D3028, accent #BEF264, text #E8F1EC, muted #A5B9AD, border #49665A, error #F87171; Be Vietnam Pro/sans-serif fallback. Giữ keyboard/reduced motion, desktop nhiều cột và responsive mobile.

`src/data/{schema,game,benchmarks,validation,reports}` quản lý JSON và báo cáo; `src/core/id3` thuần TypeScript chứa toán học, train, prediction, trace, traversal, stats; `src/core/game` chứa game/human/challenge; `src/core/trace` chiếu trace prefix; stores game/lab/expansion độc lập. UI không có logic train/predict tự viết hoặc số liệu giả.

Dataset gồm domain, features key/label/question/allowed values/meaning, samples id/label/attributes/icon/verification, provenance sources/conventions. Chỉ attributes trong schema được train. ID, label, icon, difficulty và nguồn không là input feature. Sáu schema giữ 8–9 thuộc tính gốc; chỉ bổ sung allowed values có ý nghĩa cho đối tượng mới.

Catalog public chỉ có game và benchmark (9 bộ phân biệt được hoặc rỗng). Ba fixture tổng hợp vector mâu thuẫn/exhaustion ở `tests/fixtures/id3`, chỉ để kiểm thử hành vi core, không có trong app. Dữ liệu gameplay không được có vector trùng.

## Quy tắc ID3

Entropy log2, bỏ số đếm 0. Tính mọi Gain thực. Hòa epsilon 1e-12 theo thứ tự schema; majority hòa theo mã Unicode. Tạo nhánh cho mọi allowed value kể cả rỗng. Không dừng chỉ vì Gain = 0. Lá: pure/empty/no-features. Empty root null; empty child majority/candidates cha. Hết features giữ candidates/ambiguity. Input sai cấu trúc bị từ chối. Missing/unseen prediction answer dùng majority nút và báo fallback/candidates. ID3 greedy không bảo đảm tối ưu toàn cục.

Train trả `{tree, trace, stats, validation}`. Decision/leaf union có metadata dataset, distribution, entropy, remaining attributes, evaluations. Trace typed union, index đơn điệu, node/parent/depth/samples, phép tính và kết quả chọn/chia/dừng. Sau Entropy ghi STOP_CONDITION_CHECKED trước tạo lá hoặc Gain. Emitter chỉ snapshot các trường NodeContext đã đặc tả, không sao chép thừa toàn bộ NodeMetadata/evaluations vào mỗi event; payload tính toán vẫn đầy đủ. Thay đổi này phục vụ dữ liệu Master mà không đổi kết quả ID3.

## Gameplay

Một hồ sơ AI = ba vòng cùng lĩnh vực/độ khó; Fisher–Yates lấy subset hợp lệ, train một lần/vòng. GameRound giữ dataset/training/answers/prediction trace/stage/outcome. Answer/undo chỉ đi cây đã train, giữ tham chiếu training. Người chơi nghĩ thầm một đối tượng, dùng bảng tham chiếu và tự xác nhận đúng/chưa đúng.

AI/Human/Campaign dùng câu Có/Không từ điều kiện thuộc tính gốc bằng giá trị. Thuộc tính nguồn hai giá trị chỉ hỏi một phía; điều kiện hằng trong subset không đưa vào. Không thêm câu hỏi đệm hay buộc độ sâu. Lab/Explorer/Challenge dùng schema nguồn; Tree Viewer chọn vòng gameplay thì dùng đúng cây Có/Không của vòng.

Human so Gain trên cùng tập ứng viên, 1000 × selected Gain / best Gain; best Gain=0 không tính điểm. Challenge xây cây theo lựa chọn từng frontier, so manual/ID3 trên cùng dataset sau khi hoàn tất, không gọi cây thủ công là ID3. Node display name/path riêng với ID quản lý, tránh lộ URL encoding/tràn chữ; ô cây 200×100 theo Dagre, inspector giữ đường đi đầy đủ.

Campaign mở cấp sau khi hoàn thành ba vòng đúng của cấp trước và dataset đủ mẫu. Grand Challenge sáu lĩnh vực × ba vòng Rookie. Session/statistics/progress chỉ trong bộ nhớ tab, tồn tại qua điều hướng nhưng mất khi reload/đóng tab.

Challenge hiển thị cây thủ công từ node gốc chưa chọn, cập nhật ngay sau mỗi lựa chọn. Desktop đặt cây cạnh danh sách frontier; node đang xử lý và path tổ tiên được highlight. Focus ô chọn đổi node đang xét, bấm node pending mở/focus ô chọn tương ứng. Projection hiển thị frontier là pending/chờ chọn, không gắn nhãn majority/no-features như một lá đã hoàn tất. Pure/empty leaves thật vẫn hiển thị bình thường. Chỉ công bố so sánh và cây baseline khi frontier rỗng; Reset trả về gốc pending. Cây thủ công chỉ hiển thị một lần, không nhân bản ở phần kết quả.

## Training Lab và cây

Dataset nguồn đầy đủ ở trên. **Các bước | Suy luận | Cây** chung section, ngang nhau trên desktop (cây rộng hơn); màn hình ≤900px xếp dọc để giữ khả năng đọc. Dataset tại node và chi tiết tính toán nằm dưới.

Playback: chuẩn bị → Entropy → kiểm tra điều kiện dừng (bước 3) → Gain toàn bộ thuộc tính đồng thời → chọn → chia → đệ quy → hoàn tất. Các giai đoạn lặp theo từng node; pure/empty/no-features bỏ qua tính Gain/chia. Trace chi tiết vẫn có mọi event. Previous/Reset/seek/playback chiếu prefix, không train lại/đọc dữ liệu tương lai hoặc sửa game session. Stats chỉ hiện ở TRAINING_COMPLETED.

Suy luận liên hệ H=0 với tập không rỗng cùng nhãn/tạo lá, H>0 với nhiều nhãn; nếu hết thuộc tính vẫn phải dừng và giữ ambiguity. Tập rỗng H(∅)=0 là quy ước, không gọi là dữ liệu thuần.

Chi tiết tính toán ghi dataset, node/parent/depth, tập S, thuộc tính đang xem khác với thuộc tính ID3 chọn. Information Gain có công thức tổng quát, thế số H(S), H(Sᵥ) theo từng nhãn, trọng số/đóng góp, tổng weighted entropy, phép trừ ra Gain. Chỉ dùng kết quả trace hiện tại, không tính lại log/entropy/Gain trong UI; số hiển thị làm tròn sáu chữ số.

Thanh playback sticky. Chế độ tập trung dùng toàn viewport, ẩn dataset/chi tiết nhưng giữ execution index/training. Mở rộng cây cho cây riêng toàn viewport với zoom/pan/Fit view; Thu nhỏ quay về chế độ trước, Esc về xem thường. Khóa focus/inert vùng nền, khôi phục focus, tự fit khi đổi kích thước. Bấm node mở Inspector ở chế độ thường.

## Routes

Hash routes: `/`, `/worlds`, `/worlds/:id/difficulty`, `/human`, `/campaign`, `/game`, `/lab`, `/tree`, `/datasets`, `/challenge`, `/results`, `/guide`. Direct/back/forward được hỗ trợ. `/limitations` đã bỏ và trả Not Found.

## Nghiệm thu và dữ kiện

Audit sáu schema đủ 32 mẫu, không trùng ID/vector, tất cả mẫu được nhận diện đúng trên cây Có/Không, không ambiguity/fallback. Unit tests tính toán/tie/multi-value/XOR/zero-gain/empty/exhaustion/fallback/trace vẫn giữ, kể cả các fixture chỉ dùng nội bộ. Test game ở mọi lĩnh vực/cấp, đặc biệt Master 32; Campaign giữ prerequisite Senior. Browser kiểm tra Master được chọn, vòng 32 đối tượng, route/navigation/catalog đã bỏ mục cũ, regression các chế độ/Lab/responsive/accessibility.

Các mẫu tự biên soạn đều có verification notes và nguồn/conventions, vẫn cần review độc lập từng ô. Cấu hình thiết bị, món ăn, nghề và địa lý là các giản lược được ghi rõ; nguồn tham khảo không chứng nhận mọi ô. Accuracy trên training dataset không đo generalization. Heuristic leakage chỉ hỗ trợ review, không chứng minh không leakage.

Chạy `npm test`, `npm run typecheck`, `npm run data:check`, `npm run build` và browser tests liên quan; báo cáo rồi dừng review. Không cài dependency mới/viết lại module không liên quan. Vercel/GitHub config đã chuẩn bị nhưng chưa deploy. Local 20 browser contexts không thay thế thử nghiệm 20 người trên URL public.
