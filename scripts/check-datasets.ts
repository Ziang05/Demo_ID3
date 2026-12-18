import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assertDataset, validateDataset } from '../src/data/validation/validate.ts';
import { train } from '../src/core/id3/train.ts';
import { predict } from '../src/core/id3/predict.ts';
import { binaryGameplay } from '../src/data/schema/binary-gameplay.ts';
import { trainingSteps } from '../src/core/trace/summary.ts';

const folder = new URL('../src/data/game/', import.meta.url);
const reports = readdirSync(folder).filter(f => f.endsWith('.json')).sort().map(file => {
  const input: unknown = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
  const validation = validateDataset(input);
  assertDataset(input);
  const working = binaryGameplay(input);
  const trained = train(working);
  const sourceTraining = train(input);
  const predictions = working.samples.map(sample => {
    const result = predict(trained.tree, sample.attributes);
    const vectorPeers = working.samples.filter(other => working.features.every(f => other.attributes[f.key] === sample.attributes[f.key]));
    return {
      id: sample.id, expected: sample.label, predicted: result.label,
      distinguishable: new Set(vectorPeers.map(s => s.label)).size === 1,
      correct: result.label === sample.label, candidates: result.candidates,
      ambiguous: result.ambiguous, fallback: result.fallback, reason: result.reason, questions: result.questions,
    };
  });
  return { file, domain: input.domain, validation, statistics: {
    datasetSize: input.samples.length, attributes: input.features.length,
    binaryQuestions: working.features.length, sourceAverageQuestions: sourceTraining.stats.averageQuestions,
    sourceRawEvents: sourceTraining.trace.length, sourceSummarySteps: trainingSteps(sourceTraining.trace).length,
    rawEvents: trained.trace.length, summarySteps: trainingSteps(trained.trace).length,
    classes: new Set(input.samples.map(s => s.label)).size, ...trained.stats,
  }, predictions };
});
const total = reports.reduce((sum, r) => sum + r.statistics.datasetSize, 0);
const lines = ['# Dataset quality report — Gameplay', '', 'Sinh bằng `npm run data:check`. Không chỉnh tay số liệu.', '',
  `${total} mẫu tự biên soạn trong ${reports.length} lĩnh vực. Mỗi lĩnh vực cần ít nhất 32 mẫu để hỗ trợ Master.`, '',
  'Các bộ minh họa trùng vector không phân biệt được và mục Giới hạn thuật toán đã bị loại khỏi ứng dụng. Audit thất bại nếu thiếu dữ liệu Master, có vector trùng, prediction sai, ambiguity hoặc fallback.', '',
  'Thống kê cây/prediction dùng biểu diễn Có/Không trên toàn bộ mẫu mỗi lĩnh vực; vòng chơi chọn subset 8/16/24/32. Source attrs là thuộc tính nguồn, questions là các điều kiện Có/Không suy ra. Training Lab dùng schema nguồn; JSON lưu số sự kiện/mốc Lab để đối chiếu.', '',
  '| Domain | Samples | Source attrs / questions | Classes | Nodes | Leaves | Depth | Avg questions | Conflicting groups | Correct / distinguishable |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |'];
for (const r of reports) {
  const s = r.statistics;
  lines.push(`| ${r.domain.name} | ${s.datasetSize} | ${s.attributes} / ${s.binaryQuestions} | ${s.classes} | ${s.nodes} | ${s.leaves} | ${s.maxDepth} | ${s.averageQuestions.toFixed(4)} | ${r.validation.conflictingGroups.length} | ${r.predictions.filter(p => p.correct && p.distinguishable).length}/${r.predictions.length} |`);
}
for (const r of reports) {
  lines.push('', `## ${r.domain.name}`, '', `Errors: ${r.validation.issues.filter(i => i.severity === 'error').length}; warnings: ${r.validation.issues.filter(i => i.severity === 'warning').length}.`, '');
  if (!r.validation.conflictingGroups.length) lines.push('Không có vector khác nhãn trùng nhau.');
  for (const issue of r.validation.issues.filter(i => i.code !== 'UNVERIFIED')) lines.push(`- ${issue.code}: ${issue.message} ${issue.sampleIds.join(', ')}`);
}
lines.push('', '## Giới hạn kiểm chứng', '',
  'Mẫu mới và cũ có verification/provenance/conventions trong JSON, vẫn cần đối chiếu độc lập từng ô. Nguồn tham khảo không chứng nhận toàn bộ dữ kiện. Structural validation không xác minh kiến thức ngoài đời.', '',
  'Average questions tính trên training tree theo trọng số mẫu, không đo generalization. Nodes/leaves/depth tính cả nhánh rỗng. Validation/warnings mô tả schema nguồn. Leakage detection là heuristic, vẫn cần review ngữ nghĩa.', '',
  'Benchmark expected tính độc lập ở ../benchmarks/expected.json. Các fixture tổng hợp có vector mâu thuẫn chỉ phục vụ unit tests trong tests/fixtures/id3, không được nạp vào app.');
const output = new URL('../src/data/reports/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('quality.json', output), JSON.stringify(reports, null, 2) + '\n');
writeFileSync(new URL('QUALITY_REPORT.md', output), lines.join('\n') + '\n');
console.log(lines.slice(0, 18).join('\n'));
console.log(`Full report: ${fileURLToPath(new URL('QUALITY_REPORT.md', output))}`);
const ids = reports.flatMap(r => r.predictions.map(p => p.id));
if (reports.length !== 6 || new Set(ids).size !== ids.length || reports.some(r =>
  !r.validation.valid || r.statistics.datasetSize < 32 ||
  r.validation.issues.some(i => i.code === 'DUPLICATE_VECTOR') ||
  r.validation.conflictingGroups.length || r.predictions.some(p => !p.correct || !p.distinguishable || p.ambiguous || p.fallback))) {
  console.error('Dataset audit failed: invalid/insufficient Master data, duplicate IDs/vectors or ambiguous predictions.');
  process.exitCode = 1;
}
