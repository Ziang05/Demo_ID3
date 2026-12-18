import { describe, expect, it } from 'vitest';
import { validateDataset, assertDataset } from '../src/data/validation/validate.ts';
import raw from '../src/data/benchmarks/balanced.json';
import type { Dataset } from '../src/data/schema/types.ts';

function valid(): Dataset { const value = structuredClone(raw); assertDataset(value); return value; }
const codes = (value: unknown) => validateDataset(value).issues.map(i => i.code);
describe('validator reports without silently fixing data', () => {
  it.each([null, [], {}, { domain: {} }])('rejects malformed input %j', v => { expect(validateDataset(v).valid).toBe(false); });
  it('accepts valid categorical schema', () => { expect(validateDataset(valid()).valid).toBe(true); });
  it('empty dataset is explicit warning', () => { const d = valid(); d.samples = []; expect(codes(d)).toContain('EMPTY_DATASET'); });
  it('missing features', () => { const d = valid(); delete d.samples[0]!.attributes.a; expect(codes(d)).toContain('MISSING_FEATURE'); });
  it('missing label', () => { const d = valid(); d.samples[0]!.label = ''; expect(codes(d)).toContain('MISSING_LABEL'); });
  it('duplicate IDs', () => { const d = valid(); d.samples[1]!.id = d.samples[0]!.id; expect(codes(d)).toContain('DUPLICATE_ID'); });
  it('invalid values', () => { const d = valid(); d.samples[0]!.attributes.a = 'bad'; expect(codes(d)).toContain('INVALID_VALUE'); });
  it('unknown attributes', () => { const d = valid(); d.samples[0]!.attributes.secret = 'bad'; expect(codes(d)).toContain('UNKNOWN_ATTRIBUTE'); });
  it('duplicate feature keys and allowed values', () => {
    const d = valid(); d.features.push(structuredClone(d.features[0]!)); d.features[0]!.values.push('0'); expect(codes(d)).toContain('DUPLICATE_ATTRIBUTE'); expect(codes(d)).toContain('DUPLICATE_VALUE');
  });
  it('invalid schema values', () => { const d = valid(); d.features[0]!.values = []; expect(codes(d)).toContain('INVALID_SCHEMA'); });
  it('unused attributes/values and conflicting vectors', () => {
    const d = valid(); d.samples[1]!.attributes.a = '0'; const before = JSON.stringify(d); const r = validateDataset(d);
    expect(r.issues.map(i => i.code)).toEqual(expect.arrayContaining(['UNUSED_ATTRIBUTE', 'UNUSED_VALUE', 'DUPLICATE_VECTOR', 'CONFLICTING_LABELS']));
    expect(r.valid).toBe(true); expect(r.distinguishable).toBe(false); expect(r.conflictingGroups).toEqual([d.samples.map(s => s.id)]); expect(JSON.stringify(d)).toBe(before);
  });
  it('same-label duplicate vectors are redundant, distinguishable', () => {
    const d = valid(); d.samples[1]!.attributes.a = '0'; d.samples[1]!.label = 'no'; const r = validateDataset(d); expect(r.distinguishable).toBe(true); expect(codes(d)).toContain('DUPLICATE_VECTOR'); expect(codes(d)).not.toContain('CONFLICTING_LABELS');
  });
  it('flags high-cardinality and answer-like names, while metadata is ignored', () => {
    const d = valid(); expect(codes(d)).toContain('ANSWER_LEAKAGE'); d.features[0]!.key = 'label';
    for (const s of d.samples) { s.attributes = { label: s.label }; s.icon = s.label; s.difficulty = 'easy'; }
    d.features[0]!.values = ['no', 'yes']; expect(codes(d)).toContain('ANSWER_LEAKAGE'); expect(codes(d)).not.toContain('UNKNOWN_ATTRIBUTE');
  });
  it('verification and source metadata checked', () => {
    const d = valid(); d.samples[0]!.verification = { status: 'needs-review', notes: 'Review required.' }; expect(codes(d)).toContain('UNVERIFIED');
    expect(codes({ ...d, provenance: { ...d.provenance, sources: [null] } })).toContain('INVALID_SCHEMA');
  });
});
