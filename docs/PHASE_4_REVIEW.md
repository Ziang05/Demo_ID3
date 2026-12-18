# Review Phase 4 trước finalization

Đọc lại PROJECT_SPEC, IMPLEMENTATION_PLAN và đặc tả Word. Các tiêu chí Human Detective (Gain cùng subset/zero guard), Challenge (manual feature choices/comparison cùng dataset), Campaign (ba vòng/unlock/đủ mẫu) đã có unit tests và E2E ở phase trước. Kiểm tra lại: 90 unit tests, typecheck và data audit đạt; lần chạy browser baseline gặp lỗi artifact khi hai runner dùng chung output directory, không phải assertion gameplay. Đã dừng các runner chồng nhau, toàn bộ suite sẽ được chạy tuần tự trong Phase 5.

Không có lỗi thuật toán/dữ liệu mới chặn Phase 5. Các vấn đề cần xử lý trong phase này: rà accessibility và opacity sau transition, contrast của các ứng viên bị loại, cross-browser, responsive nhiều route, performance và cấu hình deploy. Giữ nguyên ID3 engine, schemas, datasets, game modes và design tokens. Không tự deploy hoặc thêm persistence/CSV/chế độ ngoài kế hoạch.
