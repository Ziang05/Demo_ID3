# Algorithm Challenge — sửa hiển thị đường dẫn node

## Review cây đang xây tại mỗi node

Cây người chơi nay có ngay khi bắt đầu và cập nhật theo choices, không chờ đến khi hoàn tất. Desktop đặt cây và danh sách frontier cạnh nhau; danh sách có vùng cuộn riêng để cây không bị đẩy khỏi vùng làm việc khi thêm nhánh. Lịch sử choices chuyển xuống dưới. Mobile xếp dọc, bảng chọn không ép min-width gây tràn.

Node pending hiển thị “Chờ chọn thuộc tính”, không hiện nhãn majority/no-features của placeholder nội bộ như kết quả phân loại. Tô node đang chọn và path tổ tiên; focus ô chọn đổi highlight, bấm node pending mở card và focus ô chọn tương ứng. Sau khi chia, ưu tiên node con đang chờ của nhánh vừa xử lý. Khi xong, cây đó trở thành cây hoàn chỉnh; baseline/so sánh chỉ hiện sau khi hết frontier, không vẽ trùng cây người chơi lần thứ hai. Inspector đầy đủ của cây hoàn tất vẫn giữ.

Không đổi buildChallenge, dữ liệu, cách chọn thuộc tính hay quy tắc dừng. Thay đổi ở projection/view, layout và tương tác chọn node.

Kiểm chứng lần cập nhật này: 114/114 unit tests, typecheck và production build đạt. Challenge đạt 4/4 trên Chromium desktop/mobile, Firefox và WebKit. Sau điều chỉnh responsive và bổ sung kiểm tra reset, chạy lại Challenge cùng debugger Training Lab trên Chromium desktop/mobile: 4/4 đạt. Build vẫn có cảnh báo dependency `use no memo` và chunk lớn hơn 500 kB đã có trước thay đổi này. Giữ dev server tại http://127.0.0.1:5173 để review.

Sau khi chọn thuộc tính, ID nội bộ có dạng `root/...` chứa URL encoding bị đưa trực tiếp vào lịch sử lựa chọn, tiêu đề node và subtitle cây. ID dài tràn qua node khác; nhãn thuộc tính cũng dùng key kỹ thuật như habitat/cover.

Thay đổi:

- Dùng tên hiển thị ngắn Gốc/Nút n và nhãn thuộc tính tiếng Việt trong lịch sử, danh sách node cần chia và cây.
- Đường đi dựng từ chính cấu trúc cây, nhãn schema và giá trị nhánh, ví dụ Gốc → Môi trường hoạt động chính = cạn. Không parse/đổi ID nội bộ, choices hoặc edges.
- Inspector hiển thị tên node, đường đi đầy đủ và tên node con đọc được.
- Ô cây giữ kích thước 200×100 theo Dagre, tên/subtitle tối đa hai dòng và có ngắt chữ, ngăn tràn nội dung. Nút vẫn có accessible name và tooltip chứa tên đầy đủ.

Không sửa train/entropy/Gain, stopping conditions, dữ liệu, cơ chế chọn thuộc tính hay so sánh hai cây. Không thêm dependency.

Unit tests: 99/99; typecheck và build đạt. Browser expansion: 4/4 đạt trên Chromium desktop/mobile, Firefox và WebKit, kiểm tra chuỗi chọn habitat → cover, hoàn tất cây, dữ liệu tiếng Việt không bị lộ `%...`, giới hạn subtitle, inspector và hồi quy Human/Campaign. Chạy thêm debugger Training Lab desktop vì dùng chung renderer: 1/1 đạt. Đã xem ảnh Challenge sau sửa tại `artifacts/screenshots/challenge-paths-desktop-chromium.png`. Build còn warning dependency `use no memo` có sẵn. Dev server hiện có giữ chạy; không deploy, dừng review.
