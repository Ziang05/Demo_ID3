import type { ReplayNode } from '../../core/trace/replay.ts';
import type { AttributeEvaluation } from '../../core/id3/informationGain.ts';

/** Substitute counts and recorded results; never recompute entropy or Gain in the UI. */
export function GainCalculation({ node, evaluation, label }: {
  node: ReplayNode; evaluation: AttributeEvaluation; label: string;
}) {
  const size = node.context.samples.length;
  return <ol className="gain-calculation-steps" data-testid="gain-calculation-steps">
    <li>
      <h3>1. Entropy trước khi chia tại {node.context.nodeId}</h3>
      <p className="math-formula">H(S) = −Σ p(c) log₂ p(c)</p>
      <p className="substitution">H(S) = {node.terms?.map(t => `−(${t.count}/${size}) × log₂(${t.count}/${size}) [${t.label}]`).join(' + ') || '0'} = <strong>{node.context.entropy.toFixed(6)} bit</strong></p>
    </li>
    <li>
      <h3>2. Chia theo {label}, tính Entropy và trọng số từng nhánh</h3>
      <p className="math-formula">H(Sᵥ) = −Σ p(c | v) log₂ p(c | v); wᵥ = |Sᵥ| / |S|</p>
      {evaluation.partitions.map(p => <div className="gain-branch-calculation" key={p.value}>
        <h4>Nhánh {p.value} · {p.samples.length}/{size} mẫu</h4>
        <p className="substitution">H(Sᵥ) = {p.samples.length
          ? Object.entries(p.distribution).filter(([, count]) => count > 0).map(([c, count]) => `−(${count}/${p.samples.length}) × log₂(${count}/${p.samples.length}) [${c}]`).join(' + ')
          : '0 (tập rỗng, theo quy ước)'} = <strong>{p.entropy.toFixed(6)} bit</strong></p>
        <p>Trọng số wᵥ = {p.samples.length}/{size} = {p.weight.toFixed(6)}.</p>
        <p>Đóng góp wᵥ × H(Sᵥ) = {p.weight.toFixed(6)} × {p.entropy.toFixed(6)} = <strong>{p.weightedEntropy.toFixed(6)} bit</strong>.</p>
      </div>)}
    </li>
    <li>
      <h3>3. Cộng Entropy có trọng số sau khi chia</h3>
      <p className="math-formula">H(S | A) = Σᵥ (|Sᵥ| / |S|) × H(Sᵥ)</p>
      <p className="substitution">H(S | {label}) = {evaluation.partitions.map(p => `${p.weight.toFixed(6)} × ${p.entropy.toFixed(6)}`).join(' + ')} = <strong>{evaluation.weightedEntropy.toFixed(6)} bit</strong></p>
    </li>
    <li>
      <h3>4. Tính Information Gain của {label}</h3>
      <p className="math-formula">IG(S, A) = H(S) − H(S | A)</p>
      <p className="math-formula">IG(S, {label}) = {node.context.entropy.toFixed(6)} − {evaluation.weightedEntropy.toFixed(6)} = <strong>{evaluation.gain.toFixed(6)} bit</strong></p>
    </li>
  </ol>;
}
