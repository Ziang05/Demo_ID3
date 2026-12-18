import type { Dataset, Feature } from './types.ts';

/** Equality questions preserve the original information, using ordinary yes/no predicates. */
export function binaryGameplay(dataset: Dataset): Dataset {
  const predicates = dataset.features.flatMap(feature =>
    (feature.values.length === 2 ? feature.values.slice(0, 1) : feature.values).map(value => ({
      original: feature.key,
      value,
      key: JSON.stringify([feature.key, value]),
      label: `${feature.label}: ${value}?`,
    })),
  ).filter(p => {
    const count = dataset.samples.filter(s => s.attributes[p.original] === p.value).length;
    return count > 0 && count < dataset.samples.length;
  });
  const features: Feature[] = predicates.map(p => ({
    key: p.key,
    label: p.label,
    question: `${p.label} (Có/Không)`,
    values: ['Có', 'Không'],
    description: `Có khi thuộc tính ${p.original} của mẫu gốc bằng “${p.value}”; Không trong các trường hợp còn lại. Không bổ sung dữ kiện ngoài dataset gốc.`,
  }));
  return {
    ...dataset,
    features,
    samples: dataset.samples.map(sample => ({
      ...sample,
      attributes: Object.fromEntries(predicates.map(p => [
        p.key, sample.attributes[p.original] === p.value ? 'Có' : 'Không',
      ])),
    })),
    provenance: {
      ...dataset.provenance,
      conventions: [...dataset.provenance.conventions,
        'Gameplay dùng câu hỏi Có/Không từ điều kiện bằng một giá trị của thuộc tính gốc. Thuộc tính có hai giá trị chỉ cần hỏi một phía. Không thêm câu hỏi đệm hay thay đổi ID3.',
      ],
    },
  };
}
