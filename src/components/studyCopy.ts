import type { Cut, FoldMode, ProjectDocument } from '../types';

export function studyCopy(project: ProjectDocument, foldMode: FoldMode): ProjectDocument {
  const cuts: Cut[] = structuredClone(project.cuts.slice(0, project.cursor));
  if (!cuts.length) {
    const points = [[0, .06], [.31, .17], [0, .28]].map(([x, y]) => ({
      x: x * project.paperSizeMm, y: y * project.paperSizeMm,
    }));
    cuts.push({ id: 'sample', label: '示范剪口', shape: 'triangle', points });
  }
  return { ...project, foldMode, cuts, cursor: cuts.length };
}
