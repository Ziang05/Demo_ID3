# Review dữ liệu Master và bỏ mục Giới hạn thuật toán

Yêu cầu mới nhất: bỏ phần Giới hạn thuật toán, loại các đối tượng trùng vector không phân biệt được, bổ sung đủ dữ liệu cho Master ở sáu lĩnh vực. Yêu cầu này thay thế quy tắc giữ tám mẫu minh họa riêng ở các phase trước.

## Dữ liệu

| Lĩnh vực | Trước | Bổ sung | Hiện tại |
| --- | ---: | ---: | ---: |
| Animal | 30 | 2 | 32 |
| Technology | 22 | 10 | 32 |
| Food | 24 | 8 | 32 |
| Transportation | 18 | 14 | 32 |
| Career | 20 | 12 | 32 |
| Geography | 18 | 14 | 32 |
| Tổng | 132 | 60 | 192 |

Giữ các đối tượng gameplay cũ và schema 8–9 thuộc tính. Chỉ thêm allowed values có ý nghĩa, không thêm feature định danh, nhãn, icon hoặc số thứ tự để ép phân biệt. Không đưa lại các mẫu animals-07/08, technology-20/21, transport-11/12, geography-09/10. Bộ JSON/registry/README và report riêng của tám mẫu đó đã xóa.

Mẫu mới:

- Animal: Axolotl, giun đất.
- Technology: bàn phím USB, chuột quang USB, bảng vẽ không màn hình, máy in 3D FDM, quét mã vạch USB, loa thông minh, ghi âm cầm tay, camera hành trình, bộ phát WiFi di động, NAS.
- Food: Pancake, Waffle, falafel, hummus, paella hải sản, Pad Thai tôm, canh miso đậu phụ, bánh bao nhân heo.
- Transportation: scooter điện đứng, xe máy điện, xe đạp đôi, xe ba bánh chở hàng, xe lăn tay/điện, buýt điện, tải nặng diesel, cẩu tự hành, tàu hỏa điện, ca nô máy, thuyền chèo, máy bay piston nhỏ, quadcopter.
- Career: thú y, kế toán, thủ thư, nhiếp ảnh, biên dịch, phiên dịch, mộc, hàn, cắt tóc, lễ tân khách sạn, kiểm lâm, xét nghiệm y tế.
- Geography: Hoa Kỳ, Mexico, Ecuador, Chile, Argentina, Bolivia, Nepal, Bangladesh, Sri Lanka, Iceland, Na Uy, Phần Lan, Morocco, Madagascar.

## Loại mục cũ và mở Master

Đã gỡ navigation/breadcrumb/route `/limitations`, nhánh UI đặc biệt trong Training Lab, nhóm limitations trong catalog/selector/Explorer và audit/report cũ. Route cũ về Not Found. Catalog public còn sáu game và chín benchmark; ba ví dụ tổng hợp không phân biệt được (conflicting, zero-gain, no-features) chuyển ra `tests/fixtures/id3` để giữ kiểm thử core mà không xuất hiện trong app.

Rookie 8, Junior 16, Senior 24, Master 32 có đủ mẫu cho mọi lĩnh vực qua availability hiện có, không hardcode mở cấp. AI/Human/Challenge dùng bộ chọn độ khó chung. Campaign có sáu chặng Master nhưng vẫn yêu cầu hoàn thành Senior; điều kiện ba vòng đúng không bị nới.

Audit mới chặn thiếu mẫu Master, trùng ID/vector và prediction sai/ambiguity/fallback. Mốc hiện tại: 192/192 prediction training gameplay đúng, mỗi lĩnh vực không có conflict; câu hỏi Có/Không trung bình 5,03–5,19 trên full dataset. Số câu do cây thật quyết định.

## Nguồn và quy ước

Các mẫu mới là **tự biên soạn, needs-review**, có provenance và conventions trong JSON. Không coi số liệu audit là xác minh kiến thức hay generalization. Cấu hình thiết bị/phương tiện và công thức món ăn được chọn theo biến thể điển hình; lịch nghề, kích thước/tập tính sinh vật, nhóm khí hậu/địa hình đều có giản lược.

Tham khảo đã tra cứu gồm [Australian Museum — Earthworms](https://australian.museum/learn/animals/worms/australian-earthworms/), [BLS — Occupational Outlook Handbook](https://www.bls.gov/ooh/), [UN M49](https://unstats.un.org/unsd/methodology/m49/), [Synology — NAS basics](https://event.synology.com/en-me/NASbuyingguide/All), [DJI — Mini 3](https://www.dji.com/mini-3/specs), [Good Food — Pad Thai](https://www.bbcgoodfood.com/recipes/pad-thai). Nguồn hỗ trợ cách mô tả và quy ước, không chứng nhận mọi ô của 60 đối tượng. Một số tài liệu nguồn không đọc được toàn văn qua công cụ tra cứu nên không đánh dấu mẫu là verified.

## Tối ưu trace cho Master

Khi kiểm tra Career Master 32 đối tượng/112 điều kiện Có/Không, phát hiện emitter dùng spread NodeMetadata nên nhân bản cả evaluations/partitions ở các event không cần chúng. Một BEST_ATTRIBUTE_SELECTED có chuỗi JSON dài 16.995.444 ký tự; sau sửa còn 161.920 ký tự với cùng dữ liệu. Đây là độ dài chuỗi, không phải số byte UTF-8 (thông báo tiến độ trước đó đã gọi xấp xỉ là MB). Emitter nay chỉ snapshot tám trường NodeContext đã đặc tả và payload của event. Không đổi entropy/Gain/tree/prediction hoặc payload đánh giá thuộc tính.

Đo local một lượt Career: train 3.177 → 2.684 ms, duyệt đủ 32 đối tượng 1.231 → 251 ms. Đây là phép đo định hướng trên môi trường local, không phải SLA hay benchmark thiết bị thực. Unit kiểm tra trace không sao chép `evaluations`/`majorityLabel` ngoài contract, benchmark và replay vẫn đầy đủ.

## Kiểm thử

114/114 unit tests, typecheck và data audit đạt. Audit sau tối ưu vẫn 192/192 đúng. Chạy riêng bộ core có thêm assertions context: 38/38 đạt. Một lượt unit trước tối ưu timeout 5s ở Career Master; sau tối ưu không tăng timeout hoặc bỏ kiểm tra kết quả. Tách kiểm thử các mức thành từng ca domain/difficulty để xác định lỗi rõ hơn; vẫn duyệt mọi đối tượng của mọi mức, gồm toàn bộ Master.

Production browser suite hoàn tất: **53 passed / 3 skipped**, không có lỗi, trên Chromium desktop/mobile, Firefox và WebKit. Ba skip là bản lặp bài 20 contexts đã chạy đạt một lần trên desktop. Đã kiểm tra Master bật ở sáu world và vòng Master 32 đối tượng; campaign guard; bỏ mục/route/dataset cũ; hồi quy game/Lab/Challenge; accessibility và responsive. Local 20 contexts không thay thế thử nghiệm 20 người trên URL public.

Sau khi làm rõ convention Hoa Kỳ là 48 bang liền kề (không đổi vector), đã chạy lại production build và build report thành công. Dev server hiện có tại 127.0.0.1:5173 được giữ chạy. Dừng để review, chưa deploy.

Thao tác dọn thư mục rỗng `src/data/limitations` bị chính sách công cụ chặn (`blocked by policy`). Toàn bộ file bên trong đã xóa; thư mục rỗng không còn tham gia app, catalog hoặc audit. Không thử vượt chặn bằng cách khác.

Build đạt; có warning dependency `use no memo` từ trước và warning chunk entry mới vượt 500 kB raw do tăng dữ liệu (khoảng 526 kB raw/151 kB gzip). Không tăng ngưỡng để giấu warning, không thêm dependency/đổi stack/theme hoặc deploy.
