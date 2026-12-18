import { test, expect } from '@playwright/test';
test('human questions, manual tree completion and campaign launch work', async ({ page }) => {
  await page.goto('/#/human');
  await page.getByRole('button', { name: 'Bắt đầu thử thách' }).click();
  await page.locator('.answer-grid').first().getByRole('button').first().click();
  await expect(page.locator('.data-table tbody tr').first()).toBeVisible();
  await page.locator('.answer-grid').last().getByRole('button').first().click();
  await expect(page.getByRole('status')).toContainText('Đối tượng bí mật');
  await page.goto('/#/challenge');
  const liveTree = page.getByTestId('challenge-live-tree');
  await expect(liveTree.locator('.id3-node.pending')).toHaveCount(1);
  await expect(liveTree.locator('.id3-node.leaf')).toHaveCount(0);
  await expect(liveTree).toContainText('Chờ chọn thuộc tính');
  await expect(page.getByRole('heading', { name: 'So sánh hoàn tất trên cùng dataset' })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Chia Gốc', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Chia Gốc', exact: true }).selectOption('habitat');
  await expect(liveTree.locator('.id3-node.decision')).toHaveCount(1);
  const frontierCount = await page.locator('select[aria-label^="Chia "]').count();
  await expect(liveTree.locator('.id3-node.pending')).toHaveCount(frontierCount);
  await expect(liveTree.locator('.id3-node.pending.highlighted')).toHaveCount(1);
  const targetNode = liveTree.locator('.id3-node.pending').last();
  await targetNode.click();
  await expect(page.locator('.challenge-frontier .schema-feature.is-active select')).toBeFocused();
  await page.screenshot({ path: `artifacts/screenshots/challenge-building-${test.info().project.name}.png`, fullPage: true });
  const nextNode = page.locator('select[aria-label^="Chia "]').first();
  if (await nextNode.count()) await nextNode.selectOption('cover');
  await expect(page.locator('main')).not.toContainText(/%[0-9A-F]{2}/i);
  await expect(page.locator('main')).not.toContainText('root/');
  for (let i = 0; i < 150; i++) {
    const select = page.locator('select[aria-label^="Chia "]').first();
    if (!(await select.count())) break;
    const value = await select.locator('option').nth(1).getAttribute('value');
    await select.selectOption(value!);
  }
  await expect(
    page.getByRole('heading', { name: 'So sánh hoàn tất trên cùng dataset' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cây người chơi', exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/%[0-9A-F]{2}/i);
  expect(await page.locator('.id3-node > span').evaluateAll(elements => elements.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true);
  await page.locator('.id3-node').first().click();
  await expect(page.getByTestId('node-inspector').first()).toContainText('Đường đi:');
  await expect(page.getByTestId('node-inspector').first()).not.toContainText('root/');
  await page.screenshot({ path: `artifacts/screenshots/challenge-paths-${test.info().project.name}.png`, fullPage: true });
  await page.getByRole('button', { name: 'Reset cây người chơi' }).click();
  await expect(liveTree.locator('.id3-node.pending')).toHaveCount(1);
  await expect(liveTree.locator('.id3-node.decision')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'So sánh hoàn tất trên cùng dataset' })).toHaveCount(0);
  await page.goto('/#/campaign');
  await expect(page.getByRole('heading', { name: 'Campaign Map' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Master/ }).first()).toBeDisabled();
  await page.getByRole('button', { name: 'Bắt đầu Grand Challenge' }).click();
  await expect(page.getByRole('heading', { name: 'Hãy nghĩ đến một đối tượng.' })).toBeVisible();
});
