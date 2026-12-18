# Phase 4 — Game Expansion

Đã đọc lại PROJECT_SPEC, implementation plan và toàn bộ đặc tả Word. Review Phase 3 trước triển khai: 84 unit tests, 10 production E2E, typecheck/build đều pass. Còn warning dependency `use no memo`, chưa xác minh dữ kiện từng ô, thiết bị vật lý/Safari/Firefox/20 người; không có lỗi chặn chuyển phase.

## Phạm vi

- Human Detective: RNG chọn bí mật trong subset gameplay đúng độ khó; chọn thuộc tính chưa dùng, nhận câu trả lời thật, thu hẹp ứng viên, tự đoán và ghi nhận đúng/sai. Mỗi câu so Gain người chơi với best Gain ở cùng subset; score = 1000 × IG/best, best=0 trả null thay vì chia cho 0.
- Algorithm Challenge: tự chọn feature tại mỗi frontier, tự tạo toàn bộ nhánh theo schema, dừng khi pure/empty/no-features. Khi hoàn thành mới so nodes/leaves/depth/average questions/classification với ID3 trên chính dataset đó. Có cây người chơi và cây ID3 tương tác; reset không sửa dataset. Không mặc định cây ID3 tối ưu toàn cục.
- Campaign Map: mỗi chặng dùng phiên AI Detective ba vòng đã có; đúng cả ba vòng để ghi nhận/mở cấp tiếp theo. Mức cần nhiều mẫu hơn dataset bị khóa. Grand Challenge gồm sáu lĩnh vực, mỗi lĩnh vực ba vòng Rookie; không hardcode số câu hỏi/depth. Campaign và Human statistics chỉ trong bộ nhớ tab.
- Giữ 132 mẫu gameplay/8 mẫu giới hạn riêng; không thay engine ID3, session AI, design tokens hoặc thêm dependency. Không triển khai Phase 5/deploy/CSV.

## File thay đổi

Mới: `src/core/game/human.ts`, `src/core/game/challenge.ts`, `src/stores/expansion-store.ts`, `src/features/game/expansion.tsx`, `src/features/decision-tree/static-tree.tsx`, `tests/expansion.test.ts`, `tests/e2e/expansion.spec.ts`, báo cáo này.

Sửa: app lazy routes `/human`, `/challenge`, `/campaign`; App Shell navigation; CSS cho sidebar cuộn khi nhiều mục; PROJECT_SPEC/IMPLEMENTATION_PLAN/README. Các module đang hoạt động không bị viết lại.

## Nghiệm thu

**90/90 unit tests**, typecheck, production build và data audit pass. Browser E2E cuối **12/12 pass** trên desktop/mobile Chromium qua Microsoft Edge: đặt câu hỏi/đoán Human, hoàn thành cây thủ công/so sánh, Master khóa và khởi tạo Grand Challenge, cùng toàn bộ regression Phase 2/3. Đã xem ảnh UI local. Không có lỗi chặn trong bộ kiểm tra đã chạy; build còn warning dependency đã có.

Giới hạn: không lưu tiến trình qua reload; thống kê chỉ trong tab, không leaderboard; dữ liệu needs-review chưa được xác minh từng ô; chưa kiểm thử physical mobile/Safari/Firefox/20 người, chưa deploy. Dừng sau Phase 4 để review.
