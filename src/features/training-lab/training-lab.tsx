import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { catalogEntry } from '../../data/catalog.ts';
import { useLabStore } from '../../stores/lab-store.ts';
import { replayTrace, PSEUDOCODE, PSEUDOCODE_LINE } from '../../core/trace/replay.ts';
import { trainingSteps } from '../../core/trace/summary.ts';
import { DatasetSelect } from '../dataset/dataset-controls.tsx';
import { SampleTable } from '../dataset/sample-table.tsx';
import { CalculationPanels } from './calculation-panels.tsx';
import { TreeGraph } from '../decision-tree/tree-graph.tsx';
import { NodeInspector } from '../decision-tree/node-inspector.tsx';
import { Card } from '../../components/ui/card.tsx';
import { Button } from '../../components/ui/button.tsx';
import { LAB_STAGES, Reasoning, stageFor } from './reasoning.tsx';
import { useFocusMode } from './use-focus-mode.ts';

export default function TrainingLab() {
  const state = useLabStore();
  const [treeExpanded, setTreeExpanded] = useState(false);
  const [returnToFocus, setReturnToFocus] = useState(false);
  const { focused, setFocused, workspace } = useFocusMode(treeExpanded ? '[data-tree-toggle]' : '[data-focus-toggle]');
  const treeOnly = focused && treeExpanded;
  const logContainer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = logContainer.current;
    const selected = container?.querySelector<HTMLElement>('[aria-current="step"]');
    if (container && selected)
      container.scrollTop = selected.offsetTop - container.clientHeight / 2;
  }, [state.index, state.training]);
  useEffect(() => {
    if (!state.playing) return;
    const timer = window.setInterval(() => useLabStore.getState().tick(), 1000 / state.speed);
    return () => window.clearInterval(timer);
  }, [state.playing, state.speed]);
  const entry = catalogEntry(state.key);
  const replay = useMemo(
    () => replayTrace(state.training.trace, state.index),
    [state.training, state.index],
  );
  const event = replay.current;
  const current = event ? (replay.nodes[event.nodeId] ?? null) : null;
  const inspected = state.selectedNode ? (replay.nodes[state.selectedNode] ?? null) : null;
  const path = useMemo(() => {
    const ids: string[] = [];
    let node = current;
    while (node) {
      ids.unshift(node.context.nodeId);
      node = node.context.parentNodeId ? (replay.nodes[node.context.parentNodeId] ?? null) : null;
    }
    return ids;
  }, [current, replay.nodes]);
  const last = state.training.trace.length - 1;
  const checkpoints = trainingSteps(state.training.trace);
  const steps = state.detailed ? state.training.trace.map((e, index) => ({ index, title: e.type })) : checkpoints;
  const position = steps.findIndex(step => step.index === state.index);
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">THEO DÕI MỘT QUYẾT ĐỊNH ĐƯỢC HÌNH THÀNH</span>
        <h1>Training Lab</h1>
        <p>Theo dõi các quyết định chính của ID3: so sánh Gain của tất cả thuộc tính, chọn thuộc tính tốt nhất và tạo nhánh. Bật Trace chi tiết khi cần xem từng phép tính.</p>
      </div>
      <Card>
        <div className="lab-toolbar">
          <DatasetSelect
            value={state.key}
            onChange={state.load}
          />
          <p className="small-muted" data-testid="training-source">{entry.dataset.domain.name} · {entry.dataset.samples.length} mẫu · {entry.dataset.features.length} thuộc tính</p>
          <span className="tiny-pill">TRAINING</span>
          <label><input type="checkbox" checked={state.detailed} onChange={e => state.setDetailed(e.target.checked)} /> Trace chi tiết</label>
          <a href="#/datasets" className="text-primary">
            Dataset Explorer ↗
          </a>
        </div>
        {state.error && <p role="alert">{state.error}</p>}
      </Card>
      <div ref={workspace} className={`lab-workspace${focused ? ' is-focused' : ''}${treeOnly ? ' is-tree-expanded' : ''}`} role={focused ? 'dialog' : undefined} aria-modal={focused || undefined} aria-label={focused ? (treeOnly ? 'Cây quyết định mở rộng' : 'Training Lab tập trung') : undefined}>
      <Card className="debugger-controls" data-testid="lab-playback">
        <div className="playback-buttons">
          <Button variant="outline" data-focus-toggle aria-pressed={focused} onClick={() => { setTreeExpanded(false); setFocused(!focused); }}>
            {focused ? 'Thoát tập trung' : 'Chế độ tập trung'}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => state.step(-1)}
            disabled={state.index === 0}
            aria-label="Previous Step"
          >
            <SkipBack />
          </Button>
          <Button onClick={state.toggle} aria-label={state.playing ? 'Pause' : 'Play'}>
            {state.playing ? <Pause /> : <Play />}
            {state.playing ? 'Pause' : 'Play'}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => state.step(1)}
            disabled={state.index === last}
            aria-label="Next Step"
          >
            <SkipForward />
          </Button>
          <Button variant="ghost" onClick={state.reset} aria-label="Reset">
            <RotateCcw />
            Reset
          </Button>
          <label className="speed-select">
            Tốc độ
            <select
              aria-label="Playback Speed"
              value={state.speed}
              onChange={(e) => state.setSpeed(Number(e.target.value))}
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
          <span className="step-progress" data-testid="step-counter">
            Bước {position + 1}/{steps.length}{!state.detailed && ` · ${last + 1} sự kiện gốc`}
          </span>
        </div>
        <input
          type="range"
          aria-label="Execution Step"
          min={0}
          max={steps.length - 1}
          value={position}
          onChange={(e) => state.seek(steps[Number(e.target.value)]!.index)}
        />
        <div className="current-event" data-testid="current-event">
          <strong>{state.detailed ? event?.type : steps[position]?.title}</strong>
          <span>
            {event?.nodeId} · depth {event?.depth} · {event?.sampleIds.length} mẫu
          </span>
        </div>
      </Card>
      <Card className="lab-source-data" aria-label="Dataset huấn luyện" data-testid="source-dataset">
        <div className="section-heading compact">
          <h2>Dataset huấn luyện</h2>
          <span className="small-muted">{entry.dataset.domain.name} · {entry.dataset.samples.length} mẫu · {entry.dataset.features.length} thuộc tính</span>
        </div>
        <SampleTable samples={entry.dataset.samples} features={entry.dataset.features} />
      </Card>
      <Card className="lab-overview" aria-label="Theo dõi huấn luyện" data-testid="lab-overview">
        <div className="lab-stages">
          <h2 className="section-title">Các bước thực hiện</h2>
          <ol>{LAB_STAGES.map((label, index) => <li key={label} aria-current={stageFor(event) === index ? 'step' : undefined}>
            <span>{index + 1}</span><span>{label}</span>
          </li>)}</ol>
        </div>
        <div className="lab-reasoning" data-testid="lab-reasoning" tabIndex={0} role="region" aria-label="Suy luận bước hiện tại">
          <h2 className="section-title">Suy luận</h2>
          <Reasoning event={event} node={current} dataset={entry.dataset} />
        </div>
      <div className="lab-tree" data-testid="lab-tree">
        <div className="section-heading compact">
          <h2>Cây đang hình thành</h2>
          <span className="small-muted">{Object.keys(replay.nodes).length} nút đã được vào</span>
          <Button variant="outline" size="sm" data-tree-toggle aria-expanded={treeOnly} onClick={() => {
            if (treeOnly) { setTreeExpanded(false); setFocused(returnToFocus); }
            else { setReturnToFocus(focused); setTreeExpanded(true); setFocused(true); }
          }}>{treeOnly ? 'Thu nhỏ cây' : 'Mở rộng cây'}</Button>
        </div>
        <TreeGraph
          viewMode={treeOnly ? 'expanded' : focused ? 'focus' : 'standard'}
          replay={replay}
          dataset={entry.dataset}
          activePath={path}
          onInspect={(id) => { setFocused(false); state.inspect(id); }}
        />
      </div>
      </Card>

      {current && (
        <>
          <Card className="lab-current-data" data-testid="current-dataset">
            <h2 className="section-title">Dataset tại {current.context.nodeId}</h2>
            <p className="small-muted">
              Các thuộc tính còn lại: {current.context.remainingAttributes.join(', ') || '∅'}
            </p>
            <SampleTable
              samples={current.context.samples}
              features={entry.dataset.features}
              highlight={event?.sampleIds ?? []}
            />
          </Card>
          <details className="lab-calculation-details" open={state.detailed}>
          <summary>Công thức và phép tính chi tiết</summary>
          <CalculationPanels
            key={`${state.key}/${current.context.nodeId}`}
            node={current}
            dataset={entry.dataset}
            detailed={true}
          />
          </details>
        </>
      )}
      <div className={`lab-debug-grid${state.detailed ? '' : ' summary-mode'}`}>
        {state.detailed && <Card>
          <h2 className="section-title">Pseudocode</h2>
          <ol className="pseudocode">
            {PSEUDOCODE.map((line, i) => (
              <li
                key={line}
                aria-current={event && PSEUDOCODE_LINE[event.type] === i ? 'step' : undefined}
              >
                <code>{line}</code>
              </li>
            ))}
          </ol>
        </Card>}
        <Card>
          <h2 className="section-title">{state.detailed ? 'Recursive Call Stack' : 'Trạng thái huấn luyện'}</h2>
          {state.detailed && <>
          <ol className="call-stack" data-testid="call-stack">
            {replay.callStack.map((id, i) => (
              <li key={id}>
                <span>depth {i}</span>
                <strong>{id}</strong>
                <small>{replay.nodes[id]?.context.samples.length ?? '…'} mẫu</small>
              </li>
            ))}
          </ol>
          {!replay.callStack.length && (
            <p className="small-muted">Stack rỗng — training đã hoàn tất.</p>
          )}
          </>}
          <p className="small-muted">
            S = {event?.sampleIds.length ?? 0} mẫu · A = {event?.remainingAttributes.length ?? 0}{' '}
            thuộc tính
          </p>
          {replay.stats && (
            <div className="training-stats" data-testid="training-completed">
              Hoàn tất: {replay.stats.nodes} nút · {replay.stats.leaves} lá · max depth{' '}
              {replay.stats.maxDepth} · trung bình {replay.stats.averageQuestions.toFixed(3)} câu
              hỏi.<p>Kết quả trên training dataset, không đo generalization.</p>
            </div>
          )}
        </Card>
      </div>
      <NodeInspector node={inspected} edges={replay.edges} dataset={entry.dataset} />
      <Card className="execution-log">
        <h2 className="section-title">{state.detailed ? 'Execution Log' : 'Các mốc suy luận chính'}</h2>
        <div ref={logContainer}>
          {steps.filter(step => step.index <= state.index).map((step, position) => { const e = state.training.trace[step.index]!; return (
            <button
              key={e.stepId}
              type="button"
              aria-current={e.stepId === state.index ? 'step' : undefined}
              onClick={() => state.seek(e.stepId)}
            >
              <span>{String(position + 1).padStart(3, '0')}</span>
              <strong>{step.title}</strong>
              <small>
                {e.nodeId} · depth {e.depth}
              </small>
            </button>
          ); })}
        </div>
      </Card>
      </div>
    </>
  );
}
