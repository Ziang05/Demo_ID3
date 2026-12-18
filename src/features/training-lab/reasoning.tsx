import type { TraceEvent } from '../../core/id3/trace.ts';
import type { ReplayNode } from '../../core/trace/replay.ts';
import type { Dataset } from '../../data/schema/types.ts';

export const LAB_STAGES = [
  'Chuẩn bị tập dữ liệu',
  'Tính Entropy của tập dữ liệu',
  'Kiểm tra điều kiện dừng',
  'Tính Information Gain của từng thuộc tính',
  'Chọn thuộc tính có Information Gain lớn nhất',
  'Phân chia tập dữ liệu',
  'Lặp lại quá trình đệ quy',
  'Hoàn thành cây quyết định và dự đoán',
];

export function stageFor(event: TraceEvent | null): number {
  switch (event?.type) {
    case 'ENTROPY_CALCULATED': return 1;
    case 'STOP_CONDITION_CHECKED': return 2;
    case 'ATTRIBUTE_EVALUATED':
    case 'INFORMATION_GAIN_CALCULATED': return 3;
    case 'BEST_ATTRIBUTE_SELECTED':
    case 'NODE_CREATED': return 4;
    case 'DATASET_SPLIT': return 5;
    case 'RECURSION_ENTERED':
    case 'RECURSION_EXITED': return 6;
    case 'NODE_ENTERED': return event.parentNodeId ? 6 : 0;
    case 'LEAF_CREATED': return 2;
    case 'TRAINING_COMPLETED':
    case 'PREDICTION_STEP':
    case 'PREDICTION_COMPLETED': return 7;
    default: return 0;
  }
}

export function Reasoning({ event, node, dataset }: {
  event: TraceEvent | null; node: ReplayNode | null; dataset: Dataset;
}) {
  if (!event || !node) return <p>Chưa có dữ liệu huấn luyện.</p>;
  const stage = stageFor(event);
  const stopReason = event.type === 'STOP_CONDITION_CHECKED' ? event.payload.reason : node.reason;
  const name = (key: string) => dataset.features.find(f => f.key === key)?.label ?? key;
  return <>
    <p className="small-muted">{event.nodeId} · {event.sampleIds.length} mẫu · độ sâu {event.depth}</p>
    {stage === 0 && <p>Chuẩn bị {event.sampleIds.length} mẫu với {event.remainingAttributes.length} thuộc tính. ID3 sẽ tìm thuộc tính giúp giảm độ bất định nhiều nhất để chia tập dữ liệu.</p>}
    {(stage === 1 || stage === 2) && <p>
      Entropy của tập hiện tại: <strong>H(S) = {node.context.entropy.toFixed(6)} bit</strong>.{' '}
      {!event.sampleIds.length
        ? 'Tập dữ liệu rỗng: quy ước H(∅) = 0. Không có mẫu để kết luận dữ liệu thuần nhất.'
        : node.context.entropy === 0
          ? 'Entropy = 0: tất cả mẫu cùng nhãn, tập dữ liệu thuần nhất.'
          : 'Entropy > 0: các mẫu còn mang nhiều nhãn, tập dữ liệu chưa thuần nhất.'}
    </p>}
    {stage === 2 && <p>
      {stopReason === 'empty'
        ? 'Đạt điều kiện dừng vì tập rỗng: tạo lá dùng nhãn đa số của nút cha; nếu gốc rỗng thì không có nhãn dự đoán.'
        : stopReason === 'pure'
          ? 'Đạt điều kiện dừng vì Entropy = 0 và tập không rỗng: tạo lá mang nhãn chung, không cần tính Gain hay chia tiếp.'
          : stopReason === 'no-features'
            ? 'Dù Entropy > 0, đã hết thuộc tính nên phải dừng: tạo lá theo nhãn đa số và giữ các ứng viên chưa phân biệt được. Dữ liệu vẫn chưa thuần nhất.'
            : 'Entropy > 0 và vẫn còn thuộc tính. Chưa đạt điều kiện dừng; tiếp tục tính Information Gain để tìm phép chia giảm Entropy.'}
    </p>}
    {stage === 3 && <p>So sánh mức giảm Entropy của các thuộc tính. Đã đánh giá {node.evaluations.length}/{event.remainingAttributes.length} thuộc tính. {node.evaluations.length === event.remainingAttributes.length ? 'Toàn bộ kết quả Gain được hiển thị cùng lúc; bước tiếp theo sẽ chọn thuộc tính tốt nhất.' : 'Chưa kết luận cho đến khi so sánh xong.'}</p>}
    {stage >= 3 && stage <= 5 && node.evaluations.length > 0 && <>
      <dl className="reasoning-gains">
        {node.evaluations.map(e => <div key={e.attribute}>
          <dt>{name(e.attribute)}</dt><dd>{e.gain.toFixed(6)}</dd>
        </div>)}
      </dl>
      {node.attribute && <p><strong>{name(node.attribute)}</strong> có Gain lớn nhất ({node.evaluations.find(e => e.attribute === node.attribute)?.gain.toFixed(6)} bit), nên được chọn làm nút. Nếu hòa Gain trong 1e-12, ưu tiên thứ tự schema.</p>}
    </>}
    {event.type === 'DATASET_SPLIT' && <p>Chia theo <strong>{name(event.payload.attribute)}</strong>: {event.payload.partitions.map(p => `${p.value}: ${p.samples.length} mẫu`).join('; ')}. Tiếp tục ID3 trên từng nhánh chưa thuần nhất.</p>}
    {stage === 6 && <p>{event.type === 'RECURSION_EXITED' ? 'Đã xử lý xong một nhánh, trở về nút cha để xét nhánh tiếp theo.' : 'ID3 xử lý lần lượt từng nhánh, áp dụng lại quá trình tính Entropy, so sánh Gain và chia trên tập con. Mỗi nhánh chỉ dùng các thuộc tính còn lại.'}</p>}
    {event.type === 'LEAF_CREATED' && <p>{node.explanation} {node.ambiguous ? `Chưa thể phân biệt các nhãn: ${node.candidates.join(', ')}.` : `Kết quả tại lá: ${node.label ?? 'Không có nhãn'}.`}</p>}
    {stage === 7 && <p>Cây đã huấn luyện xong. Khi có câu trả lời, dự đoán sẽ đi từ gốc theo các nhánh đến nút lá. Màn hình này chưa thực hiện một lượt dự đoán cho đối tượng cụ thể.</p>}
  </>;
}
