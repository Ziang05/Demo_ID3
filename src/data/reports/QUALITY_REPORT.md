# Dataset quality report — Gameplay

Sinh bằng `npm run data:check`. Không chỉnh tay số liệu.

192 mẫu tự biên soạn trong 6 lĩnh vực. Mỗi lĩnh vực cần ít nhất 32 mẫu để hỗ trợ Master.

Các bộ minh họa trùng vector không phân biệt được và mục Giới hạn thuật toán đã bị loại khỏi ứng dụng. Audit thất bại nếu thiếu dữ liệu Master, có vector trùng, prediction sai, ambiguity hoặc fallback.

Thống kê cây/prediction dùng biểu diễn Có/Không trên toàn bộ mẫu mỗi lĩnh vực; vòng chơi chọn subset 8/16/24/32. Source attrs là thuộc tính nguồn, questions là các điều kiện Có/Không suy ra. Training Lab dùng schema nguồn; JSON lưu số sự kiện/mốc Lab để đối chiếu.

| Domain | Samples | Source attrs / questions | Classes | Nodes | Leaves | Depth | Avg questions | Conflicting groups | Correct / distinguishable |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Animal World | 32 | 9 / 57 | 32 | 63 | 32 | 6 | 5.0313 | 0 | 32/32 |
| Career World | 32 | 8 / 112 | 32 | 63 | 32 | 6 | 5.0625 | 0 | 32/32 |
| Food World | 32 | 8 / 98 | 32 | 63 | 32 | 6 | 5.0938 | 0 | 32/32 |
| Geography | 32 | 8 / 75 | 32 | 63 | 32 | 7 | 5.1875 | 0 | 32/32 |
| Technology | 32 | 8 / 75 | 32 | 63 | 32 | 6 | 5.0625 | 0 | 32/32 |
| Transportation | 32 | 8 / 64 | 32 | 63 | 32 | 6 | 5.0938 | 0 | 32/32 |

## Animal World

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Career World

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Food World

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Geography

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Technology

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Transportation

Errors: 0; warnings: 32.

Không có vector khác nhãn trùng nhau.

## Giới hạn kiểm chứng

Mẫu mới và cũ có verification/provenance/conventions trong JSON, vẫn cần đối chiếu độc lập từng ô. Nguồn tham khảo không chứng nhận toàn bộ dữ kiện. Structural validation không xác minh kiến thức ngoài đời.

Average questions tính trên training tree theo trọng số mẫu, không đo generalization. Nodes/leaves/depth tính cả nhánh rỗng. Validation/warnings mô tả schema nguồn. Leakage detection là heuristic, vẫn cần review ngữ nghĩa.

Benchmark expected tính độc lập ở ../benchmarks/expected.json. Các fixture tổng hợp có vector mâu thuẫn chỉ phục vụ unit tests trong tests/fixtures/id3, không được nạp vào app.
