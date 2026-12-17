import { useEffect, useState } from 'react';
import type { Analysis, FoldMode, Goal, ProjectDocument } from '../types';
import { analyzeAsync } from '../geometry/client';
import { regionPath } from '../geometry/engine';
import { studyCopy } from './studyCopy';
import Dialog from './Dialog';
import './fold-study.css';

const folds: FoldMode[] = [2, 4, 8];
const guesses = ['变少', '不变', '变多'];
function Sheet({ result, size, negative, fold, title }: {
  result?: Analysis; size: number; negative: boolean; fold: FoldMode; title: string;
}) {
  const half = size / 2;
  const issue = result?.issues.find(i => i.step);
  return <section>
    <h3>{title} · {fold} 层</h3>
    {!result ? <div className="fold-veil">先猜一猜</div> : !result.validSequence ?
      <p role="status">{issue?.step ? '第 ' + issue.step + ' 刀未通过。' : ''}{issue?.message ?? '无法完成这组剪口。'}</p> : <>
      <svg role="img" aria-label={fold + ' 层展开，' + result.holeCount + ' 个孔'} viewBox={[-half,-half,size,size].join(' ')}>
        <rect x={-half} y={-half} width={size} height={size} fill={negative ? 'var(--zs-canvas-retain)' : 'var(--zs-canvas-cut)'}/>
        <path d={regionPath(result.unfolded)} fillRule="evenodd" fill={negative ? 'var(--zs-canvas-cut)' : 'var(--zs-canvas-retain)'}/>
      </svg>
      <strong>{result.holeCount} 个孔 · {result.componentCount} 片纸</strong>
      <p>剪去 {(100 * (1 - result.areaMm2 / size ** 2)).toFixed(1)}%</p>
      {result.status === 'uncertain' && <p>边界接触，结构待核。</p>}
    </>}
  </section>;
}

export default function FoldStudy({ project, goal, onClose }: {
  project: ProjectDocument; goal?: Goal; onClose: () => void;
}) {
  const [fold, setFold] = useState<FoldMode>(project.foldMode === 8 ? 4 : 8);
  const [count, setCount] = useState(project.cursor);
  const useCuts = (n:number) => { setCount(n); pick(undefined); invert(false); };
  const [guess, pick] = useState<number>();
  const [negative, invert] = useState(false);
  const [pair, setPair] = useState<Analysis[]>();
  const [failed, fail] = useState(false);
  const [retry, again] = useState(0);
  useEffect(() => {
    let live = true;
    setPair(undefined); fail(false);
    Promise.all([project.foldMode,fold].map(f => analyzeAsync(studyCopy({ ...project, cursor:count }, f), count ? goal : undefined)))
      .then(results => { if (live) setPair(results); })
      .catch(() => { if (live) fail(true); });
    return () => { live = false; };
  }, [fold, project, goal, retry, count]);
  const [left, right] = pair ?? [];
  const valid = left?.validSequence && right?.validSequence && !pair?.some(a => a.status === 'uncertain');
  const failedAt = right?.issues.find(i => i.step)?.step ?? 0;
  const answer = valid ? Math.sign(right.holeCount - left.holeCount) + 1 : -1;
  const reveal = guess !== undefined;
  return <Dialog wide title="同一刀，换个折法" eyebrow="折法实验 · 只读副本" onClose={onClose}>
    <div className="fold-study">
      <p>{count ? '沿用原稿的前 ' + count + ' 刀' : '使用独立的三角形示范剪口'}，位置和尺寸保持不变。原作品与课程进度不受影响。</p>
      <div className="study-actions">副本折法
        {folds.filter(f => f !== project.foldMode).map(f => <button key={f} aria-pressed={fold === f} onClick={() => {
          if (fold !== f) { pick(undefined); setFold(f); invert(false); }
        }}>{f} 层</button>)}
        {!!project.cursor && <button onClick={() => useCuts(count ? 0 : project.cursor)}>{count ? '换用示范刀' : '返回原稿'}</button>}
        {count > 0 && count < project.cursor && <button onClick={() => useCuts(project.cursor)}>恢复完整刀序</button>}
        <button aria-pressed={negative} onClick={() => invert(!negative)}>{negative ? '看保留的纸' : '看剪掉的负形'}</button>
      </div>
      {failed ? <button onClick={() => again(retry+1)}>计算失败，重新计算</button> : !pair ? <p role="status">正在逐刀复算…</p> : <>
        <div className="fold-pair">
          <Sheet result={left} size={project.paperSizeMm} negative={negative} fold={project.foldMode} title={count ? '原稿' : '示范'}/>
          <Sheet result={reveal ? right : undefined} size={project.paperSizeMm} negative={negative} fold={fold} title="副本"/>
        </div>
        {!reveal ? <div className="study-actions">副本的孔数会{guesses.map((g, i) => <button key={g} onClick={() => pick(i)}>{g}</button>)}<button onClick={() => pick(-1)}>直接揭晓</button></div> :
          <div className="fold-feedback" role="status">
            <strong>{!valid ? '这组刀序暂不判分。' : (guess === -1 ? '' : guess === answer ? '猜对了。' : '你猜会' + guesses[guess] + '。') + '孔数' + guesses[answer] + '。'}</strong>
            {valid && <p>每刀按 {fold} 层映射，剪口先被纸边裁切，再随展开拼合。只数封闭的剪除区域，连通外缘的缺口不算孔。</p>}
            {valid && goal && !!count && <p>沿用原课几何条件，副本{right.goalPassed ? '满足' : '未满足'}目标。此处只作对照。</p>}
            {failedAt > 1 && <button onClick={() => useCuts(failedAt-1)}>只比较前 {failedAt-1} 刀</button>}
            <button onClick={() => pick(undefined)}>再猜一次</button>
          </div>}
      </>}
    </div>
  </Dialog>;
}
