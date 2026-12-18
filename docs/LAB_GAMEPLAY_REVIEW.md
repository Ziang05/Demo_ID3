# Review Training Lab và gameplay Có/Không

Yêu cầu: lược bỏ playback quá chi tiết và câu hỏi tiết lộ quá nhiều đáp án; người dùng chọn Có/Không, giữ đối tượng hiện tại. Đây là điều chỉnh sau Phase 5, không mở phase mới hoặc thay stack/design system.

## Kết quả

Lab mặc định dừng tại quyết định chia có ích, trình bày toàn bộ Gain và thuộc tính được chọn cùng lúc. Không phát riêng từng phép tính theo nhãn/thuộc tính hoặc các lần vào/ra đệ quy. Entropy từng nhãn, partitions và call stack nằm trong chế độ “Trace chi tiết”. Trace gốc không bị xóa; cả hai chế độ replay cùng dữ liệu, cây cuối và thống kê. Previous/Next/slider/log/playback dùng cùng các mốc; đổi chế độ không train lại.

| Dataset nguồn | Events chi tiết | Mốc mặc định | Câu hỏi trung bình trước | Có/Không |
| --- | ---: | ---: | ---: | ---: |
| Animal | 724 | 16 | 2,2667 | 4,9667 |
| Career | 386 | 7 | 1,4000 | 4,4000 |
| Food | 598 | 9 | 1,5000 | 4,6667 |
| Geography | 260 | 6 | 1,4444 | 4,2222 |
| Technology | 432 | 8 | 1,5455 | 4,5455 |
| Transportation | 352 | 8 | 1,7222 | 4,2222 |

Số câu hỏi trong bảng đo toàn bộ mẫu mỗi lĩnh vực; Lab dùng schema nguồn. Vòng chơi thực tế dùng subset 8/16/24 và có số câu khác. Rookie 8 đối tượng vẫn có thể kết thúc trong 3 câu. Không thêm câu hỏi đệm để ép độ dài.

Gameplay AI/Human/Campaign chuyển mỗi điều kiện “thuộc tính = giá trị” thành câu Có/Không. Thuộc tính nguồn có hai giá trị chỉ cần một câu điều kiện, điều kiện hằng trên subset bị bỏ. Số cột điều kiện có thể nhiều hơn 8–9 thuộc tính nguồn: đây là đổi biểu diễn, không cắt thuộc tính hay thêm dữ kiện. Điều kiện trả lời luôn có ý nghĩa theo schema gốc, không dùng ID/nhãn làm feature. Tất cả 132 đối tượng giữ nguyên ID/nhãn/dữ kiện; 8 mẫu giới hạn vẫn nằm riêng.

Thẻ đối tượng giữ bảng tham chiếu thuộc tính gốc. Dataset Explorer, Lab và Algorithm Challenge dùng dữ liệu nguồn; hai cây Challenge so sánh trên cùng subset/schema nguồn. Tree Viewer chọn vòng gameplay thì hiển thị cây Có/Không thật của vòng.

## Phạm vi thay đổi

`core/trace/summary.ts`, playback store và Training Lab/calculation panels: gom mốc và giữ tùy chọn chi tiết. `data/schema/binary-gameplay.ts`, game session và UI liên quan: chuyển biểu diễn, giữ dữ liệu tham chiếu. Audit và unit/browser tests đối chiếu hai chế độ. Core ID3, sáu JSON nguồn, benchmarks, limitations, dependency và design tokens giữ nguyên.

## Kiểm thử

- `npm test`: **98/98**, sáu test files đạt. Bao gồm playback tóm tắt, đổi chế độ/autoplay không train lại, cùng Gain/tree/stats và nhận diện toàn bộ mẫu qua biểu diễn Có/Không.
- `npm run typecheck`: đạt.
- `npm run data:check`: đạt; 132/132 prediction gameplay đúng, không ambiguity/fallback; bốn cặp giới hạn vẫn báo ambiguity như dự kiến.
- `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e`: production build đạt; lượt cuối **37 passed / 3 skipped**, không có lỗi. Đủ Chromium desktop/mobile, Firefox và WebKit; ba skip là bản lặp bài 20 contexts đã chạy đạt một lần trên desktop. Bao gồm cả tóm tắt/chi tiết, chuyển chế độ/back/reset, bảng Gain đầy đủ, ba vòng Có/Không/undo, Human/Challenge/Campaign, keyboard, axe và responsive.
- Lượt Chromium trước đó: 17 pass / 2 fail / 1 skip. Hai lỗi ở test mới do so `innerText` với matcher dùng `textContent` làm khác xuống dòng; sửa dùng `useInnerText: true`, lượt cuối xác nhận đạt cả bốn cấu hình. Không đổi nội dung hay nới số liệu kỳ vọng.
- `npm run build:report`: đạt. Build còn warning có sẵn `use no memo` trong dependency, không bị ẩn.

Đã xem ảnh Lab tóm tắt desktop và Game Arena; ảnh tái lập nằm tại `artifacts/screenshots/`. Không có lỗi chặn trong các kiểm tra đã chạy. Dừng để người dùng review.

Chưa deploy. Việc xác minh dữ kiện từng ô và thử thiết bị vật lý/public URL vẫn theo checklist Phase 5.
