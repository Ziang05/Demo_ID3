import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { catalogEntry, GROUP_NAMES } from '../../data/catalog.ts';
import { validateDataset } from '../../data/validation/validate.ts';
import { DatasetSelect } from './dataset-controls.tsx';
import { SampleTable } from './sample-table.tsx';
import { Card } from '../../components/ui/card.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useLabStore } from '../../stores/lab-store.ts';
import { navigate } from '../../app/router.ts';

export default function DatasetExplorer() {
  const [key, setKey] = useState('game/animals');
  const [query, setQuery] = useState('');
  const entry = catalogEntry(key);
  const { dataset } = entry;
  const report = useMemo(() => validateDataset(dataset), [dataset]);
  const samples = dataset.samples.filter((s) =>
    `${s.id} ${s.label} ${Object.values(s.attributes).join(' ')}`
      .toLocaleLowerCase('vi')
      .includes(query.toLocaleLowerCase('vi')),
  );
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">DỮ LIỆU LÀ ĐIỂM BẮT ĐẦU</span>
        <h1>Dataset Explorer</h1>
        <p>
          Đối chiếu schema, mẫu, nguồn và cảnh báo của sáu lĩnh vực gameplay và các benchmark.
        </p>
      </div>
      <Card>
        <div className="lab-toolbar">
          <DatasetSelect
            value={key}
            onChange={(key) => {
              setKey(key);
              setQuery('');
            }}
          />
          <span className={`collection-tag ${entry.group}`}>{GROUP_NAMES[entry.group]}</span>
          <Button
            onClick={() => {
              useLabStore.getState().load(key);
              navigate('/lab');
            }}
          >
            Mở trong Training Lab
          </Button>
        </div>
        <p className="small-muted">{dataset.domain.description}</p>
        <div className="explorer-summary">
          <span>{dataset.samples.length} mẫu</span>
          <span>{dataset.features.length} thuộc tính</span>
          <span>{new Set(dataset.samples.map((s) => s.label)).size} nhãn</span>
          <span>{report.conflictingGroups.length} nhóm mâu thuẫn</span>
        </div>
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Tìm mẫu"
            placeholder="Tìm nhãn, ID hoặc đặc điểm…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <p className="small-muted">
          Hiển thị {samples.length}/{dataset.samples.length} mẫu. Tìm kiếm không thay đổi dataset
          huấn luyện.
        </p>
        <SampleTable samples={samples} features={dataset.features} />
      </Card>
      <div className="explorer-grid">
        <Card>
          <h2 className="section-title">Feature schema</h2>
          {dataset.features.map((feature) => (
            <details className="schema-feature" key={feature.key}>
              <summary>
                {feature.label} <code>{feature.key}</code>
              </summary>
              <p>{feature.description}</p>
              <p>{feature.question}</p>
              <div className="value-chips">
                {feature.values.map((v) => (
                  <span key={v}>{v}</span>
                ))}
              </div>
            </details>
          ))}
          {!dataset.features.length && (
            <p>Không có thuộc tính — benchmark kiểm tra điều kiện dừng.</p>
          )}
        </Card>
        <div className="guide-side">
          <Card>
            <h2 className="section-title">Validation & phân biệt nhãn</h2>
            <p className="small-muted">
              {report.valid ? 'Schema hợp lệ' : 'Schema có lỗi'} · {report.issues.length} cảnh
              báo/lỗi. Validation cấu trúc không xác minh dữ kiện thực tế.
            </p>
            <div className="validation-list" tabIndex={0} aria-label="Danh sách cảnh báo dữ liệu">
              {report.issues.map((issue, i) => (
                <div
                  key={i}
                  className={issue.code === 'CONFLICTING_LABELS' ? 'validation-conflict' : ''}
                >
                  <strong>{issue.code}</strong>
                  <p>{issue.message}</p>
                  {issue.sampleIds.length > 0 && <small>{issue.sampleIds.join(', ')}</small>}
                </div>
              ))}
            </div>
            {!report.issues.length && (
              <p>Không phát hiện vấn đề trong các kiểm tra đã định nghĩa.</p>
            )}
          </Card>
          <Card>
            <h2 className="section-title">Nguồn & quy ước</h2>
            <p className="small-muted">
              Loại nguồn: {dataset.provenance.kind}. {dataset.provenance.notes}
            </p>
            <ul className="source-conventions">
              {dataset.provenance.conventions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {dataset.provenance.sources.map((s) => (
              <div className="source-item" key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title} ↗
                </a>
                <p>{s.notes}</p>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
