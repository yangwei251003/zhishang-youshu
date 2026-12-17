import { expect, test } from 'vitest';
import { analyzeProject } from '../../src/geometry/engine';
import { studyCopy } from '../../src/components/studyCopy';
import { createProject, LESSONS } from '../../src/lessons';

test('每课只重放当前刀序，不改变原始坐标、历史或目标', () => {
  for (const lesson of LESSONS) {
    const p = createProject(lesson.id);
    const before = structuredClone(p);
    expect(analyzeProject(studyCopy(p, p.foldMode), lesson.goal)).toEqual(analyzeProject(p, lesson.goal));
    for (const f of [2,4,8] as const) {
      const x = studyCopy(p, f);
      const r = analyzeProject(x, lesson.goal);
      expect(r.steps).toHaveLength(x.cursor);
      if (!r.validSequence) expect(r.issues.some(i => i.step)).toBe(true);
      x.cuts[0].points[0].x = 0;
    }
    expect(p).toEqual(before);
    if (p.cursor > 1) expect(studyCopy({ ...p, cursor: 1 }, 2).cuts).toHaveLength(1);
  }
});
test('空稿展示单独示例，三种折法都有效', () => {
  const p = { ...createProject(), cursor: 0 };
  for (const f of [2,4,8] as const) {
    const r = analyzeProject(studyCopy(p, f));
    expect(r.validSequence).toBe(true);
    expect(r.holeCount).toBe(f/2);
  }
});
