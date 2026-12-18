import type { TraceEvent } from '../id3/trace.ts';
export interface TrainingStep { index: number; title: string }
/** Checkpoints point into the original trace; no algorithm results are recomputed. */
export function trainingSteps(trace: readonly TraceEvent[]): TrainingStep[] {
  return trace.flatMap((event, index) => {
    if (index === 0) return [{ index, title: 'Khởi đầu: tập dữ liệu huấn luyện' }];
    if (event.type === 'ENTROPY_CALCULATED' && (event.sampleIds.length || event.parentNodeId === null))
      return [{ index, title: 'Tính Entropy của tập dữ liệu' }];
    // Pause after the last evaluation, before selection: all Gain results, no premature winner.
    if (event.type === 'STOP_CONDITION_CHECKED' && event.payload.reason === null)
      return [{ index, title: 'Kiểm tra điều kiện dừng: tiếp tục chia' }];
    if (event.type === 'INFORMATION_GAIN_CALCULATED' && trace[index + 1]?.type === 'BEST_ATTRIBUTE_SELECTED')
      return [{ index, title: 'Tính Information Gain của tất cả thuộc tính hiện tại' }];
    if (event.type === 'BEST_ATTRIBUTE_SELECTED')
      return [{ index, title: 'Chọn thuộc tính có Information Gain lớn nhất' }];
    if (event.type === 'DATASET_SPLIT')
      return [{ index, title: 'Phân chia tập dữ liệu' }];
    if (event.type === 'RECURSION_ENTERED' && trace[index + 1]?.sampleIds.length)
      return [{ index, title: 'Lặp lại quá trình đệ quy trên nhánh tiếp theo' }];
    if (event.type === 'LEAF_CREATED' && (event.sampleIds.length || event.parentNodeId === null))
      return [{ index, title: 'Kiểm tra điều kiện dừng và tạo lá' }];
    if (event.type === 'TRAINING_COMPLETED') return [{ index, title: 'Hoàn tất cây và thống kê' }];
    return [];
  });
}
