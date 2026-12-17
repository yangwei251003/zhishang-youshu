import { test, expect } from '@playwright/test';

for (const width of [375, 1320]) test('只读折法实验 · ' + width, async ({page}) => {
  await page.setViewportSize({width, height:880});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact:true });
  await button('直接进入工坊').click();
  if (width === 375) await button('观察 · 展开纸').click();
  await button('对比折法').click();
  await button('变多').click();
  const section = page.locator('.fold-study');
  await expect(section).toContainText('第 5 刀未通过');
  await button('只比较前 4 刀').click();
  await button('直接揭晓').click();
  await expect(section.locator('svg')).toHaveCount(2);
  expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await button('换用示范刀').click();
  await button('变少').click();
  await expect(section).toContainText('猜对了');
  await button('看剪掉的负形').click();
  await expect(button('看保留的纸')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await expect(button('对比折法')).toBeFocused();
});
