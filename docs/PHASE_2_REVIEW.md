# Review Phase 2 trước khi triển khai Phase 3

Đã đọc lại PROJECT_SPEC.md, IMPLEMENTATION_PLAN.md, Prompt.docx và ID3_Detective_Project_Spec.docx. Yêu cầu review mới cho phép chuyển phase khi phase trước đạt nghiệm thu.

| Acceptance criteria Phase 2 | Kết quả kiểm tra lại |
| --- | --- |
| Home, App Shell, World/Difficulty Selection | Browser E2E pass; routes và cấp khóa hoạt động |
| AI Detective, game session, ba vòng, Results/replay | Browser E2E pass trên desktop và mobile emulation |
| Không train lại khi answer/undo | Unit test kiểm tra giữ nguyên training/tree reference |
| Gameplay chỉ dùng 132 mẫu | Audit pass, không conflict/ambiguity/fallback; 8 mẫu giới hạn vẫn riêng |
| Phiên độc lập, navigation/empty/error/keyboard | Store tests và E2E hai tab/direct routes/keyboard pass |
| Kiểm thử và production build | 72/72 Vitest, 6/6 Playwright qua Edge Chromium, build/typecheck pass |

Không phát hiện lỗi chặn Phase 3. Các giới hạn còn lại: session chỉ trong bộ nhớ tab; chưa xác minh dữ kiện từng ô; chưa kiểm thử thiết bị vật lý, Safari/Firefox, accessibility toàn diện và 20 người đồng thời. Đây là phần đã công bố, không được báo là đã nghiệm thu.

Phase 3 giữ nguyên engine và gameplay. Thêm projection thuần từ trace, state playback riêng, Training Lab, React Flow/Dagre, Recharts, Dataset Explorer/Node Inspector và mục giới hạn riêng. Không thêm CSV editing, Human Detective, Challenge, Campaign hoặc deployment.
