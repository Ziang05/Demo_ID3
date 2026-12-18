import type { Feature, Sample } from '../../data/schema/types.ts';

export function SampleTable({
  samples,
  features,
  highlight = [],
}: {
  samples: readonly Sample[];
  features: readonly Feature[];
  highlight?: readonly string[];
}) {
  return (
    <div className="data-table-scroll" tabIndex={0} aria-label="Bảng dữ liệu cuộn ngang">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Sample ID</th>
            <th scope="col">Nhãn</th>
            {features.map((f) => (
              <th scope="col" key={f.key}>
                {f.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {samples.map((sample) => (
            <tr key={sample.id} className={highlight.includes(sample.id) ? 'row-highlight' : ''}>
              <td>{sample.id}</td>
              <th scope="row">{sample.label}</th>
              {features.map((f) => (
                <td key={f.key}>{sample.attributes[f.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!samples.length && (
        <p className="table-empty">Tập dữ liệu rỗng — không có mẫu để hiển thị.</p>
      )}
    </div>
  );
}
