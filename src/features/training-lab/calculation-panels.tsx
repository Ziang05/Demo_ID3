import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ReplayNode } from '../../core/trace/replay.ts';
import type { Dataset } from '../../data/schema/types.ts';
import { SampleTable } from '../dataset/sample-table.tsx';
import { Card } from '../../components/ui/card.tsx';
import { GainCalculation } from './gain-calculation.tsx';

export function CalculationPanels({ node, dataset, detailed }: { node: ReplayNode; dataset: Dataset; detailed: boolean }) {
  const [attribute, setAttribute] = useState('');
  const name = (key: string) => dataset.features.find((f) => f.key === key)?.label ?? key;
  const evaluations = [...node.evaluations].sort((a, b) => b.gain - a.gain);
  const evaluation =
    node.evaluations.find((e) => e.attribute === attribute)
    ?? node.evaluations.find((e) => e.attribute === node.attribute)
    ?? node.evaluations.at(-1);
  const distribution = Object.entries(node.context.distribution).map(([label, count]) => ({
    label,
    count,
  }));
  return (
    <div className={`calculation-grid${detailed ? '' : ' summary-mode'}`}>
      <Card className="calculation-context" data-testid="calculation-context">
        <h2 className="section-title">Ngữ cảnh phép tính</h2>
        <dl>
          <div><dt>Dataset</dt><dd>{dataset.domain.name}</dd></div>
          <div><dt>Node đang xét</dt><dd>{node.context.nodeId} · node cha: {node.context.parentNodeId ?? 'không có (gốc)'} · độ sâu {node.context.depth}</dd></div>
          <div><dt>Tập S tại node</dt><dd>{node.context.samples.length} mẫu · {node.context.remainingAttributes.length} thuộc tính còn lại</dd></div>
          <div><dt>Thuộc tính đang xem phép tính</dt><dd>{evaluation ? <>{name(evaluation.attribute)} (<code>{evaluation.attribute}</code>)</> : 'Chưa có thuộc tính được đánh giá tại node này.'}</dd></div>
          <div><dt>Thuộc tính ID3 đã chọn</dt><dd>{node.attribute ? name(node.attribute) : 'Chưa chọn tại bước này.'}</dd></div>
        </dl>
        <p className="small-muted">S là dataset tại node đang xét, A là thuộc tính đang xem, Sᵥ là tập con với A = v, c là nhãn. Phép tính dùng kết quả đã có trong trace tại bước hiện tại; các số hiển thị làm tròn 6 chữ số.</p>
      </Card>
      {detailed && <Card data-testid="entropy-panel">
        <span className="eyebrow">ENTROPY CALCULATOR</span>
        <h2 className="section-title">Độ bất định của tập hiện tại</h2>
        <div className="math-formula">H(S) = −Σ p(c) log₂ p(c)</div>
        {node.terms ? (
          <>
            <div className="substitution">
              {node.terms.length
                ? node.terms
                    .map(
                      (t) =>
                        `−(${t.count}/${node.context.samples.length}) × log₂(${t.count}/${node.context.samples.length})`,
                    )
                    .join(' + ')
                : 'Tập rỗng: H(∅) = 0'}{' '}
              = <strong>{node.context.entropy.toFixed(6)} bit</strong>
            </div>
            <div className="data-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nhãn</th>
                    <th>Count</th>
                    <th>p(c)</th>
                    <th>−p log₂ p</th>
                  </tr>
                </thead>
                <tbody>
                  {node.terms.map((t) => (
                    <tr key={t.label}>
                      <th>{t.label}</th>
                      <td>{t.count}</td>
                      <td>{t.probability.toFixed(6)}</td>
                      <td>{Math.max(0, t.contribution).toFixed(6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="small-muted">Chưa tới ENTROPY_CALCULATED tại nút này.</p>
        )}
        <p className="small-muted">
          Quy ước 0 log₂ 0 = 0. Phép thế số lấy từ event Entropy thực tế.
        </p>
        <div className="distribution-chart" role="img" aria-label="Biểu đồ phân bố nhãn">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distribution}>
              <XAxis
                dataKey="label"
                hide={distribution.length > 6}
                tick={{ fill: '#A5B9AD', fontSize: 10 }}
              />
              <YAxis allowDecimals={false} width={26} tick={{ fill: '#A5B9AD', fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  background: '#1D3028',
                  border: '1px solid #49665A',
                  color: '#E8F1EC',
                }}
              />
              <Bar dataKey="count" name="Số mẫu" fill="#9ac78b" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>}
      <Card data-testid="gain-panel">
        <span className="eyebrow">INFORMATION GAIN</span>
        <h2 className="section-title">So sánh thuộc tính đã đánh giá</h2>
        {!detailed && <p className="small-muted">Entropy tập hiện tại: {node.context.entropy.toFixed(6)} bit. Bảng dưới tổng hợp Gain của tất cả thuộc tính tại nút này.</p>}
        <p className="small-muted">
          {node.evaluations.length}/{node.context.remainingAttributes.length} thuộc tính đã đánh giá
          tại bước hiện tại.
        </p>
        {evaluations.length ? (
          <>
            <div
              className="gain-chart"
              style={{ height: Math.max(150, evaluations.length * 36) }}
              role="img"
              aria-label="Information Gain Ranking"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={evaluations.map((e) => ({ label: name(e.attribute), gain: e.gain }))}
                  layout="vertical"
                  margin={{ left: 0, right: 12 }}
                >
                  <CartesianGrid stroke="#304A3D" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#A5B9AD', fontSize: 10 }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={110}
                    tick={{ fill: '#A5B9AD', fontSize: 10 }}
                  />
                  <Tooltip contentStyle={{ background: '#1D3028', border: '1px solid #49665A' }} />
                  <Bar dataKey="gain" name="Gain (bit)" fill="#BEF264" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="gain-numbers">
              {evaluations.map((e) => (
                <div key={e.attribute}>
                  <span>
                    {name(e.attribute)}
                    {node.attribute === e.attribute ? ' ✓' : ''}
                  </span>
                  <strong>{e.gain.toFixed(6)}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="table-empty">{detailed ? 'Chưa có ATTRIBUTE_EVALUATED tại nút này.' : 'Tiến đến mốc tiếp theo để xem toàn bộ Gain và quyết định chia.'}</p>
        )}
        <p className="selection-note">
          {node.explanation || (detailed ? 'Thuộc tính tốt nhất chỉ được công bố tại BEST_ATTRIBUTE_SELECTED.' : 'Chưa chọn thuộc tính tại mốc này.')}
        </p>
      </Card>
      {detailed && <Card className="partition-panel" data-testid="partition-panel">
        <span className="eyebrow">DATASET SPLITTING</span>
        <h2 className="section-title">Công thức và các bước tính Information Gain</h2>
        <p className="small-muted">Node {node.context.nodeId} · S có {node.context.samples.length} mẫu.</p>
        <div className="math-formula">IG(S, A) = H(S) − Σᵥ∈Values(A) (|Sᵥ| / |S|) × H(Sᵥ)</div>
        {evaluation ? (
          <>
            <label className="dataset-select">
              Thuộc tính đã đánh giá
              <select
                aria-label="Xem phép chia thuộc tính"
                value={evaluation.attribute}
                onChange={(e) => setAttribute(e.target.value)}
              >
                {node.evaluations.map((e) => (
                  <option value={e.attribute} key={e.attribute}>
                    {name(e.attribute)}
                  </option>
                ))}
              </select>
            </label>
            <p>Thuộc tính đang tính: <strong>{name(evaluation.attribute)}</strong> (<code>{evaluation.attribute}</code>) tại <strong>{node.context.nodeId}</strong>.</p>
            <GainCalculation node={node} evaluation={evaluation} label={name(evaluation.attribute)} />
            <div className="data-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Giá trị nhánh</th>
                    <th>Mẫu</th>
                    <th>Phân bố nhãn</th>
                    <th>H(Sᵥ)</th>
                    <th>Weight</th>
                    <th>Weight × H</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluation.partitions.map((p) => (
                    <tr key={p.value}>
                      <th>{p.value}</th>
                      <td>{p.samples.length}</td>
                      <td>
                        {Object.entries(p.distribution)
                          .map(([label, count]) => `${label}: ${count}`)
                          .join(', ') || '∅'}
                      </td>
                      <td>{p.entropy.toFixed(6)}</td>
                      <td>{p.weight.toFixed(6)}</td>
                      <td>{p.weightedEntropy.toFixed(6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="partition-details">
              {evaluation.partitions.map((p) => (
                <details key={p.value}>
                  <summary>
                    {p.value} · {p.samples.length} mẫu · Entropy {p.entropy.toFixed(4)}
                  </summary>
                  <SampleTable samples={p.samples} features={dataset.features} />
                </details>
              ))}
            </div>
          </>
        ) : (
          <p className="table-empty">
            Tiến đến một event ATTRIBUTE_EVALUATED để xem các partition thực.
          </p>
        )}
      </Card>}
    </div>
  );
}
