import type { Dataset, Sample } from '../schema/types.ts';

export type IssueCode = 'INVALID_SCHEMA' | 'EMPTY_DATASET' | 'DUPLICATE_ATTRIBUTE' | 'DUPLICATE_VALUE' | 'MISSING_FEATURE' | 'MISSING_LABEL' | 'DUPLICATE_ID' | 'INVALID_VALUE' | 'UNKNOWN_ATTRIBUTE' | 'UNUSED_ATTRIBUTE' | 'UNUSED_VALUE' | 'DUPLICATE_VECTOR' | 'CONFLICTING_LABELS' | 'ANSWER_LEAKAGE' | 'UNVERIFIED';
export interface ValidationIssue { code: IssueCode; severity: 'error' | 'warning'; message: string; sampleIds: string[] }
export interface ValidationReport { valid: boolean; issues: ValidationIssue[]; distinguishable: boolean; conflictingGroups: string[][] }
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const nonempty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

export function validateDataset(input: unknown): ValidationReport {
  const issues: ValidationIssue[] = [];
  const conflictingGroups: string[][] = [];
  const add = (code: IssueCode, severity: ValidationIssue['severity'], message: string, sampleIds: string[] = []) => issues.push({ code, severity, message, sampleIds });
  const result = (): ValidationReport => ({ valid: !issues.some(i => i.severity === 'error'), issues, distinguishable: conflictingGroups.length === 0 && !issues.some(i => i.severity === 'error'), conflictingGroups });
  if (!record(input) || !record(input.domain) || !nonempty(input.domain.id) || !nonempty(input.domain.name) || !nonempty(input.domain.description) || !Array.isArray(input.features) || !Array.isArray(input.samples) || !record(input.provenance) || !['authored', 'reference', 'benchmark'].includes(String(input.provenance.kind)) || !Array.isArray(input.provenance.sources) || !Array.isArray(input.provenance.conventions) || !nonempty(input.provenance.notes)) {
    add('INVALID_SCHEMA', 'error', 'Dataset cần domain, features[], samples[], provenance hợp lệ.');
    return result();
  }
  for (const source of input.provenance.sources) {
    if (!record(source) || !nonempty(source.title) || !nonempty(source.url) || !nonempty(source.notes)) add('INVALID_SCHEMA', 'error', 'Source cần title/url/notes.');
  }
  if (!input.provenance.conventions.every(nonempty)) add('INVALID_SCHEMA', 'error', 'Conventions phải là chuỗi không rỗng.');
  const keys = new Set<string>();
  const allowed = new Map<string, string[]>();
  for (const f of input.features) {
    if (!record(f) || !nonempty(f.key) || !nonempty(f.label) || !nonempty(f.question) || !nonempty(f.description) || !Array.isArray(f.values) || !f.values.length || !f.values.every(nonempty)) {
      add('INVALID_SCHEMA', 'error', 'Feature cần key/label/question/description và values không rỗng.'); continue;
    }
    if (keys.has(f.key)) add('DUPLICATE_ATTRIBUTE', 'error', `Feature trùng: ${f.key}`);
    keys.add(f.key); allowed.set(f.key, f.values as string[]);
    if (new Set(f.values).size !== f.values.length) add('DUPLICATE_VALUE', 'error', `Allowed values trùng: ${f.key}`);
    if (/^(id|name|label|class|answer|target|sampleid|sample_id|tên|tên_đối_tượng)$/i.test(f.key)) add('ANSWER_LEAKAGE', 'warning', `Feature ${f.key} có tên giống định danh/đáp án; cần review.`);
  }
  if (!input.samples.length) add('EMPTY_DATASET', 'warning', 'Tập rỗng: training trả lá null nếu không có majority cha.');
  const ids = new Set<string>();
  const samples: Sample[] = [];
  for (const s of input.samples) {
    if (!record(s) || !nonempty(s.id) || !record(s.attributes)) { add('INVALID_SCHEMA', 'error', 'Sample cần id và attributes object.'); continue; }
    if (!nonempty(s.label)) add('MISSING_LABEL', 'error', `Thiếu label: ${s.id}`, [s.id]);
    if (ids.has(s.id)) add('DUPLICATE_ID', 'error', `ID trùng: ${s.id}`, [s.id]);
    ids.add(s.id);
    for (const key of keys) {
      if (!(key in s.attributes)) add('MISSING_FEATURE', 'error', `Thiếu ${key}: ${s.id}`, [s.id]);
      else if (!allowed.get(key)?.includes(s.attributes[key] as string)) add('INVALID_VALUE', 'error', `Giá trị ${key} không hợp lệ: ${s.id}`, [s.id]);
    }
    for (const key of Object.keys(s.attributes)) if (!keys.has(key)) add('UNKNOWN_ATTRIBUTE', 'error', `Thuộc tính lạ ${key}: ${s.id}`, [s.id]);
    if ((s.icon !== undefined && !nonempty(s.icon)) || (s.difficulty !== undefined && !nonempty(s.difficulty))) add('INVALID_SCHEMA', 'error', `Icon/difficulty phải là chuỗi không rỗng: ${s.id}`, [s.id]);
    if (s.verification !== undefined && (!record(s.verification) || !['verified', 'authored', 'needs-review'].includes(String(s.verification.status)) || !nonempty(s.verification.notes))) add('INVALID_SCHEMA', 'error', `Verification không hợp lệ: ${s.id}`, [s.id]);
    if (record(s.verification) && s.verification.status === 'needs-review') add('UNVERIFIED', 'warning', `Chưa kiểm chứng từng ô: ${s.id}`, [s.id]);
    samples.push(s as unknown as Sample);
  }
  if (issues.some(i => i.severity === 'error')) return result();
  for (const key of keys) {
    const used = new Set(samples.map(s => s.attributes[key]));
    if (used.size <= 1) add('UNUSED_ATTRIBUTE', 'warning', `${key} không phân chia được tập hiện tại.`);
    for (const value of allowed.get(key) ?? []) if (!used.has(value)) add('UNUSED_VALUE', 'warning', `${key}=${value} không xuất hiện; tạo nhánh rỗng khi chọn feature.`);
    if (samples.length > 1 && (used.size === samples.length || samples.every(s => s.attributes[key] === s.label || s.attributes[key] === s.id))) add('ANSWER_LEAKAGE', 'warning', `${key} có giá trị duy nhất cho từng mẫu hoặc trùng nhãn/ID; cần review.`);
  }
  const groups = new Map<string, Sample[]>();
  for (const s of samples) {
    const vector = JSON.stringify([...keys].map(k => s.attributes[k]));
    groups.set(vector, [...(groups.get(vector) ?? []), s]);
  }
  for (const group of groups.values()) if (group.length > 1) {
    const sampleIds = group.map(s => s.id);
    add('DUPLICATE_VECTOR', 'warning', 'Các mẫu có cùng vector.', sampleIds);
    if (new Set(group.map(s => s.label)).size > 1) { conflictingGroups.push(sampleIds); add('CONFLICTING_LABELS', 'warning', 'Không thể phân biệt nhãn bằng schema hiện tại; giữ nguyên và báo ambiguity.', sampleIds); }
  }
  return result();
}

export function assertDataset(input: unknown): asserts input is Dataset {
  const report = validateDataset(input);
  if (!report.valid) throw new Error(report.issues.filter(i => i.severity === 'error').map(i => `${i.code}: ${i.message}`).join('\n'));
}
