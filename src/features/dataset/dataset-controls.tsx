import { datasetCatalog, GROUP_NAMES, type DatasetGroup } from '../../data/catalog.ts';

export function DatasetSelect({
  value,
  onChange,
  group,
}: {
  value: string;
  onChange: (key: string) => void;
  group?: DatasetGroup;
}) {
  return (
    <label className="dataset-select">
      Dataset
      <select aria-label="Chọn dataset" value={value} onChange={(e) => onChange(e.target.value)}>
        {(['benchmark', 'game'] as const)
          .filter((g) => !group || group === g)
          .map((g) => (
            <optgroup key={g} label={GROUP_NAMES[g]}>
              {datasetCatalog
                .filter((entry) => entry.group === g)
                .map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.dataset.domain.name} · {entry.dataset.samples.length} mẫu
                  </option>
                ))}
            </optgroup>
          ))}
      </select>
    </label>
  );
}
