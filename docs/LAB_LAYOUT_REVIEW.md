# Training Lab — bố cục tập trung

Review chi tiết Information Gain: thêm Ngữ cảnh phép tính với dataset, node/cha/độ sâu, số mẫu, thuộc tính đang xem và thuộc tính ID3 đã chọn (hai thông tin riêng). Mặc định xem thuộc tính được chọn khi đã có quyết định, hoặc thuộc tính mới đánh giá nếu chưa chọn; vẫn đổi được qua combobox. Trình bày công thức tổng quát và bốn bước: H(S) trước chia; H(Sᵥ), trọng số và đóng góp từng nhánh với phép thế số theo từng nhãn; tổng weighted entropy; hiệu để ra Gain. Mỗi nhánh hiện cả trường hợp rỗng và dataset tham chiếu có thể mở. Kết quả lấy từ trace, UI chỉ thế số, không tính lại log/entropy/Gain. Các số hiển thị làm tròn sáu chữ số. Chuyển node không giữ nhầm thuộc tính/kết quả của node trước.

Kiểm chứng chi tiết Gain: 98/98 unit tests, typecheck/build và 4/4 browser debugger tests trên Chromium desktop/mobile, Firefox, WebKit đạt. Đối chiếu Play Tennis: Sunny H=0.970951, weighted entropy=0.693536, Gain=0.246750; kiểm tra đủ bốn bước, đổi Outlook/Humidity, chuyển node-0 sang node-1 có 5 mẫu và không dùng lại evaluation của node cha. Warning dependency build có sẵn vẫn còn; dừng review.

Review hàng ngang mới nhất: desktop đặt Các bước | Suy luận | Cây thành ba cột chung một hàng, cây được ưu tiên chiều rộng. Áp dụng cả chế độ thường và chế độ tập trung, bỏ span toàn hàng và hàng grid riêng của cây. Màn hình ≤900px xếp dọc để giữ khả năng đọc; mở rộng riêng cây vẫn dùng toàn viewport. Thay đổi chỉ CSS và kiểm tra bố cục.

Kiểm chứng hàng ngang: 98/98 unit tests, typecheck/build đạt; 12/12 browser tests liên quan trên bốn cấu hình đạt, xác nhận ba cột cùng hàng trong chế độ thường/tập trung và mở rộng cây vẫn hoạt động. Sau chỉnh padding cột cây, chạy lại build và ca focus desktop: 1/1 đạt. Đã xem ảnh focus desktop. Dev server hiện có giữ chạy tại 127.0.0.1:5173; dừng để review, không deploy.

Review mới nhất thay bố cục hai section: gom Các bước, Suy luận và Cây trong một section chung. Bước/suy luận ở hàng trên, cây dùng cả chiều rộng hàng dưới. Mở rộng cây chuyển workspace sang chế độ chỉ cây toàn viewport, giữ cùng trace/replay/React Flow; tự fit lại theo kích thước mới, vẫn có zoom/pan/Fit view. Thu nhỏ cây hoặc Esc quay lại giữ execution index; nút Thu nhỏ quay về chế độ tập trung nếu mở từ đó, Esc quay về xem thường. Dùng cùng cơ chế modal/inert/khóa focus hiện có, không tạo modal lồng nhau. Ghim playback, dataset nguồn/node và giải thích Entropy được giữ.

Kiểm chứng gom section/mở rộng cây: typecheck và production build đạt. Unit lượt đầu có một timeout 5 giây ở Food khi chạy đồng thời với build; chạy lại độc lập 98/98 đạt, không đổi timeout hay logic game. Visualization lượt đầu 19 pass/1 fail ở Escape sau mở rộng trên WebKit; sửa xử lý bàn phím ở document capture để đóng modal kể cả khi focus rời container. Tách ca focus và mở rộng để kiểm chứng riêng; lượt cuối 8/8 đạt trên Chromium desktop/mobile, Firefox và WebKit, gồm axe, canvas lớn hơn 65% chiều cao viewport, đầy đủ node, Fit view, nút Thu nhỏ, Esc, khôi phục focus/index. Regression còn lại đã đạt ở lượt trước. Đã xem ảnh cây hoàn chỉnh `artifacts/screenshots/lab-expanded-tree-desktop-chromium.png`. Warning dependency có sẵn vẫn còn. Không mở lại dev server, không deploy; dừng review.

Review ghim điều khiển: phần chọn dataset tách khỏi thanh playback; playback dùng sticky ở phía trên khi cuộn toàn bộ Lab. Thêm nút Chế độ tập trung: dùng toàn màn hình cho playback, Các bước + Suy luận và cây rộng phía dưới, ẩn dataset/chi tiết trong lúc tập trung. Gain trong chế độ này chia hai cột để bớt cuộn. Desktop đủ chiều cao sẽ thấy cả ba vùng; mobile hoặc màn hình thấp cho phép cuộn trong vùng tập trung để giữ cỡ chữ và cây, thanh điều khiển vẫn ghim. Esc/nút Thoát khôi phục giao diện và focus, giữ execution index. Bấm node để inspect trở về chế độ thường xem chi tiết; cây tự fit lại khi đổi chế độ. Có giới hạn focus bàn phím và inert vùng nền khi tập trung.

Kiểm chứng ghim/tập trung: 98/98 unit tests, typecheck và production build đạt. Suite visualization: 19 pass/1 lỗi khôi phục focus trên WebKit; đã sửa để luôn trả focus về nút mở chế độ (WebKit không tự focus nút khi click). Chạy lại ca ghim/tập trung trên bốn cấu hình: 4/4 đạt, bao gồm axe trong modal, Animal đủ 9 Gain, ba vùng nằm trong viewport desktop, sticky trên mobile, Esc và giữ execution index. Ảnh `artifacts/screenshots/lab-focus-desktop-chromium.png` đã xem trực tiếp. Warning build dependency cũ vẫn còn. Không deploy; dừng review.

Review bảng dataset: thêm section Dataset huấn luyện hiển thị sẵn bảng đầy đủ của dataset đang chọn, ngay trước Các bước + Suy luận. Bảng lấy từ catalog, không lấy subset tại execution node và không đổi theo playback. Bỏ bảng nguồn thu gọn cũ trong toolbar để tránh lặp. Bảng dataset node vẫn nằm dưới cây và tiếp tục thay đổi theo bước thực hiện.

Kiểm chứng bảng nguồn: 98/98 unit tests, typecheck/build và 4/4 browser tests liên quan trên bốn cấu hình đạt. Browser xác nhận bảng hiển thị sẵn đủ 30 mẫu Animal, nằm trước section suy luận và giữ nguyên nội dung sau playback/đổi chế độ. Warning build dependency cũ vẫn được ghi nhận. Dừng review.

Bố cục mới nhất theo review: tách section ba phần cũ thành hai section nối tiếp. Section đầu chứa Các bước thực hiện và Suy luận (hai cột trên desktop, xếp dọc trên mobile). Section sau là Cây đang hình thành với chiều rộng đầy đủ và canvas cao 450px. Dataset node tiếp tục nằm sau cây. Playback, giải thích Entropy và kiểm tra dừng ở bước 3 giữ nguyên.

Kiểm chứng tách section: 98/98 unit tests, typecheck/build đạt; 4/4 browser tests liên quan trên Chromium desktop/mobile, Firefox và WebKit đạt. Browser kiểm tra section đầu có hai cột, cây nằm riêng bên dưới và dataset node nằm sau cây, cùng regression playback. Build vẫn có warning dependency cũ. Dừng review.

Review mới nhất: kiểm tra điều kiện dừng là bước 3 sau Entropy và trước Gain. Engine ghi event STOP_CONDITION_CHECKED với lý do dừng hoặc null; giao diện giải thích rõ dừng/tạo lá hay tiếp tục tính Gain. Thuật toán và kết quả phân loại giữ nguyên, chỉ bổ sung thông tin vào trace. Animal hiện có 821 events/175 mốc; số 724/161 ở các lượt trước là lịch sử trước event kiểm tra dừng.

Phần suy luận ở Entropy và kiểm tra dừng liên kết rõ H(S) với tính thuần nhất: tập không rỗng có H=0 thì cùng nhãn/tạo lá; H>0 thì còn nhiều nhãn, nếu còn thuộc tính thì tính Gain, nếu hết thuộc tính vẫn phải dừng và giữ ambiguity/candidates. Tập rỗng ghi riêng H(∅)=0 theo quy ước, không gọi là tập thuần nhất. Giá trị và lý do dừng lấy từ trace, không tính lại trong UI.

Kiểm tra sau điều chỉnh giải thích Entropy: 98/98 unit tests, typecheck/build đạt; 8/8 browser tests liên quan trên bốn cấu hình đạt. Bao gồm pure, empty, no-features và XOR, cùng regression playback/Gain. Không sửa engine/dataset; warning dependency `use no memo` vẫn có sẵn. Dừng review.

Theo yêu cầu review, nội dung chính là một section gồm ba phần: tám bước thực hiện (bước hiện tại in đậm), suy luận bằng lời và kết quả số, cây quyết định đang hình thành. Trên desktop, ba phần nằm cạnh nhau; trên màn hình nhỏ chuyển hai cột rồi một cột, không ép cây vào cột quá hẹp.

Phía trên section là dataset đang dùng với thông tin tổng quan và bảng mở rộng. Phía dưới là dataset tại node hiện tại, mục công thức/phép tính chi tiết, debugger/inspector và các mốc suy luận. Chi tiết phép tính mở độc lập với chế độ playback; bật Trace chi tiết cũng mở mục này.

Suy luận lấy Entropy, Gain, thuộc tính được chọn, partitions và stopping reason từ prefix trace hiện tại. Không hiện số liệu tương lai hoặc tính lại thuật toán. Tám bước là các giai đoạn của ID3, không phải tám lượt chạy tuyến tính: các bước lặp lại theo đệ quy. Theo review tiếp theo, chế độ mặc định tách riêng Entropy → toàn bộ Gain → chọn thuộc tính → chia → đệ quy → dừng → hoàn tất. Chỉ giữ một mốc Gain cho mỗi node, trước lúc công bố thuộc tính tốt nhất. Bỏ các nhánh rỗng khỏi playback tóm tắt nhưng vẫn giữ trong cây/trace. Animal hiện có 161 mốc thay vì 724 events; 16 mốc cũ đã được thay thế vì bỏ qua các giai đoạn quá nhanh. Khi hoàn tất, màn hình giải thích cách dự đoán bằng cây, không tự công bố dự đoán cho một đối tượng chưa được cung cấp.

Giữ nguyên ID3, dataset, gameplay, dependency và design tokens. Thay đổi giới hạn trong Training Lab, component suy luận, CSS và browser test cho bố cục mới.

Kiểm chứng:

- `npm test`: 98/98 unit tests đạt.
- `npm run typecheck`, `npm run build`, `npm run data:check`: đạt. Build còn warning dependency `use no memo` có sẵn.
- Production browser: `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e -- visualization.spec.ts finalization.spec.ts --grep-invert '20 concurrent'`: 20/20 đạt trên Chromium desktop/mobile, Firefox và WebKit. Kiểm tra ba cột cùng hàng trên desktop, tám bước/bước đang chạy, đủ Gain và kết luận, playback hai chế độ, inspector, limitations, axe và responsive 375/768/1280px. Không chạy lại bài 20 contexts vì lần này thay bố cục Lab.
- Đã xem ảnh desktop mới tại `artifacts/screenshots/lab-summary-desktop-chromium.png`; ảnh các cấu hình khác sinh cùng lượt browser.

Không có lỗi chặn trong các kiểm tra đã chạy. Dừng để người dùng review; chưa deploy.

## Kiểm chứng sau review playback đủ giai đoạn

98/98 unit tests, typecheck, production build và data audit đạt. `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e -- visualization.spec.ts`: 12/12 đạt trên Chromium desktop/mobile, Firefox và WebKit. Test xác nhận bước chuẩn bị → Entropy → Gain đủ 9 thuộc tính nhưng chưa chọn → chọn → chia; Previous/Reset, đổi chế độ, đệ quy/điều kiện dừng và cây/stats cuối giữ đúng. Mốc 161 của Animal thay thế mốc 16 trước đây; ID3 và dữ liệu không đổi. Build còn warning dependency có sẵn.
