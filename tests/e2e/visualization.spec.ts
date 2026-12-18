import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('playback stays pinned and focus mode keeps stages, reasoning and tree together', async ({ page }, testInfo) => {
  await page.goto('/#/lab');
  await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption('game/animals');
  await page.getByTestId('current-dataset').scrollIntoViewIfNeeded();
  const playback = page.getByTestId('lab-playback');
  await expect(playback).toHaveCSS('position', 'sticky');
  const pinned = await playback.boundingBox();
  expect(pinned!.y).toBeGreaterThanOrEqual(0);
  expect(pinned!.y).toBeLessThan(20);
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  const counter = await page.getByTestId('step-counter').textContent();
  await page.getByRole('button', { name: 'Chế độ tập trung', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Training Lab tập trung' });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('source-dataset')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Thoát tập trung' })).toBeFocused();
  await expect(dialog.locator('.reasoning-gains > div')).toHaveCount(9);
  if (testInfo.project.name === 'mobile-chromium') {
    await page.getByTestId('lab-tree').scrollIntoViewIfNeeded();
    const focusPlayback = await playback.boundingBox();
    expect(focusPlayback!.y).toBeGreaterThanOrEqual(0);
    expect(focusPlayback!.y).toBeLessThan(20);
  }
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  if (testInfo.project.name !== 'mobile-chromium') {
    const panelTops = await dialog.getByTestId('lab-overview').locator(':scope > div').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top));
    expect(panelTops).toHaveLength(3);
    expect(Math.max(...panelTops) - Math.min(...panelTops)).toBeLessThan(2);
    const boxes = await dialog.locator(':scope > section:visible').evaluateAll(elements => elements.map(el => {
      const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width };
    }));
    expect(boxes).toHaveLength(2);
    const viewport = page.viewportSize()!;
    for (const box of boxes) {
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(viewport.height);
      expect(box.width).toBeGreaterThan(viewport.width * .9);
    }
  }
  await page.screenshot({ path: `artifacts/screenshots/lab-focus-${testInfo.project.name}.png` });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('source-dataset')).toBeVisible();
  await expect(page.getByTestId('step-counter')).toHaveText(counter!);
  await expect(page.getByRole('button', { name: 'Chế độ tập trung', exact: true })).toBeFocused();
});

test('expanded tree fills the viewport and preserves playback when closed', async ({ page }, testInfo) => {
  await page.goto('/#/lab');
  await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption('game/animals');
  const slider = page.getByRole('slider', { name: 'Execution Step' });
  await slider.focus();
  await slider.press('End');
  const completedCounter = await page.getByTestId('step-counter').textContent();
  const nodes = await page.locator('.react-flow__node').count();
  await page.getByRole('button', { name: 'Mở rộng cây', exact: true }).click();
  const expanded = page.getByRole('dialog', { name: 'Cây quyết định mở rộng' });
  await expect(expanded).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thu nhỏ cây' })).toBeFocused();
  await expect(expanded.locator('.react-flow__node')).toHaveCount(nodes);
  const canvas = await expanded.locator('.tree-canvas').boundingBox();
  expect(canvas!.height).toBeGreaterThan(page.viewportSize()!.height * .65);
  await expanded.getByRole('button', { name: 'Fit view', exact: true }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `artifacts/screenshots/lab-expanded-tree-${testInfo.project.name}.png` });
  await page.getByRole('button', { name: 'Thu nhỏ cây', exact: true }).click();
  await expect(expanded).toHaveCount(0);
  await expect(page.getByTestId('step-counter')).toHaveText(completedCounter!);
  await page.getByRole('button', { name: 'Mở rộng cây', exact: true }).click();
  await expect(expanded).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(expanded).toHaveCount(0);
  await expect(page.getByTestId('step-counter')).toHaveText(completedCounter!);
  await expect(page.getByRole('button', { name: 'Mở rộng cây', exact: true })).toBeFocused();
});

test('entropy explains purity and each stopping condition', async ({ page }) => {
  await page.goto('/#/lab');
  for (const [key, explanation] of [
    ['pure', 'Đạt điều kiện dừng vì Entropy = 0 và tập không rỗng'],
    ['empty', 'Không có mẫu để kết luận dữ liệu thuần nhất'],
    ['xor', 'Chưa đạt điều kiện dừng; tiếp tục tính Information Gain'],
  ]) {
    await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption(`benchmark/${key}`);
    await page.getByRole('button', { name: 'Next Step', exact: true }).click();
    await expect(page.getByTestId('lab-reasoning')).toContainText('H(S) =');
    await page.getByRole('button', { name: 'Next Step', exact: true }).click();
    await expect(page.locator('.lab-stages [aria-current="step"]')).toContainText('Kiểm tra điều kiện dừng');
    await expect(page.getByTestId('lab-reasoning')).toContainText(explanation!);
  }
});

test('summary groups all Gain results into one decision and preserves detailed playback', async ({ page }, testInfo) => {
  await page.goto('/#/lab');
  await expect(page.getByRole('checkbox', { name: 'Trace chi tiết' })).not.toBeChecked();
  await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption('game/animals');
  const sourceDataset = page.getByTestId('source-dataset');
  await expect(sourceDataset.getByRole('table')).toBeVisible();
  await expect(sourceDataset.locator('tbody tr')).toHaveCount(32);
  const sourceContent = await sourceDataset.getByRole('table').textContent();
  const slider = page.getByRole('slider', { name: 'Execution Step' });
  const summaryMax = Number(await slider.getAttribute('max'));
  expect(summaryMax).toBeLessThan(724 / 2);
  const activeStage = page.locator('.lab-stages [aria-current="step"]');
  await expect(activeStage).toContainText('Chuẩn bị tập dữ liệu');
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(activeStage).toContainText('Tính Entropy');
  await expect(page.getByTestId('lab-reasoning')).toContainText('5.000000');
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(activeStage).toContainText('Kiểm tra điều kiện dừng');
  await expect(activeStage.locator('span').first()).toHaveText('3');
  await expect(page.getByTestId('lab-reasoning')).toContainText('Chưa đạt điều kiện dừng');
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(activeStage).toContainText('Tính Information Gain');
  await expect(page.locator('.reasoning-gains > div')).toHaveCount(9);
  await expect(page.getByTestId('lab-reasoning')).not.toContainText('nên được chọn làm nút');
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(activeStage).toContainText('Chọn thuộc tính');
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(page.getByTestId('gain-panel')).toContainText('9/9');
  await expect(page.locator('.gain-numbers > div')).toHaveCount(9);
  await expect(page.locator('.gain-numbers')).toContainText('✓');
  await expect(page.getByTestId('current-event')).toContainText('Phân chia tập dữ liệu');
  await expect(page.getByTestId('partition-panel')).not.toBeVisible();
  await expect(page.getByTestId('call-stack')).toHaveCount(0);
  const overview = page.getByTestId('lab-overview');
  await expect(overview.locator('.lab-stages li')).toHaveCount(8);
  await expect(overview.locator('[aria-current="step"]')).toHaveText(/Phân chia tập dữ liệu/);
  await expect(overview.locator('.reasoning-gains > div')).toHaveCount(9);
  await expect(page.getByTestId('lab-reasoning')).toContainText('nên được chọn làm nút');
  const treeSection = page.getByTestId('lab-tree');
  await expect(overview.locator('.tree-canvas')).toHaveCount(1);
  await expect(treeSection.locator('.tree-canvas')).toBeVisible();
  const overviewBox = await overview.boundingBox();
  const sourceBox = await sourceDataset.boundingBox();
  expect(overviewBox!.y).toBeGreaterThanOrEqual(sourceBox!.y + sourceBox!.height);
  const treeBox = await treeSection.boundingBox();
  const dataBox = await page.getByTestId('current-dataset').boundingBox();
  expect(treeBox!.y).toBeGreaterThan(overviewBox!.y);
  expect(treeBox!.y + treeBox!.height).toBeLessThanOrEqual(overviewBox!.y + overviewBox!.height);
  expect(dataBox!.y).toBeGreaterThanOrEqual(overviewBox!.y + overviewBox!.height);
  if (testInfo.project.name !== 'mobile-chromium') {
    await overview.scrollIntoViewIfNeeded();
    const bounds = await overview.locator(':scope > div').evaluateAll(elements => elements.map(el => {
      const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    }));
    expect(bounds).toHaveLength(3);
    expect(Math.max(...bounds.map(b => b.top)) - Math.min(...bounds.map(b => b.top))).toBeLessThan(2);
    expect(bounds[0]!.right).toBeLessThan(bounds[1]!.left);
    expect(bounds[1]!.right).toBeLessThan(bounds[2]!.left);
  }
  await page.screenshot({ path: `artifacts/screenshots/lab-summary-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole('button', { name: 'Previous Step', exact: true }).click();
  await expect(activeStage).toContainText('Chọn thuộc tính');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByTestId('step-counter')).toContainText('Bước 1/');
  await slider.focus();
  await slider.press('End');
  const stats = await page.getByTestId('training-completed').innerText();
  const nodes = await page.locator('.react-flow__node').count();
  await page.getByRole('checkbox', { name: 'Trace chi tiết' }).check();
  expect(Number(await slider.getAttribute('max'))).toBeGreaterThan(summaryMax * 4);
  await expect(page.getByTestId('training-completed')).toHaveText(stats, { useInnerText: true });
  await expect(sourceDataset.locator('tbody tr')).toHaveCount(32);
  await expect(sourceDataset.getByRole('table')).toHaveText(sourceContent!);
  await expect(page.locator('.react-flow__node')).toHaveCount(nodes);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(page.getByTestId('current-event')).toContainText('ENTROPY_CALCULATED');
  await page.getByRole('checkbox', { name: 'Trace chi tiết' }).uncheck();
  await expect(activeStage).toContainText('Tính Entropy');
});

test('debugger synchronizes calculations, history and tree without showing future nodes', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/lab');
  await expect(page.getByRole('heading', { name: 'Training Lab', exact: true })).toBeVisible();
  await page.getByRole('checkbox', {name:'Trace chi tiết'}).check();
  await expect(page.getByTestId('current-event')).toContainText('NODE_ENTERED');
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await expect(page.getByTestId('gain-panel')).toContainText('0/4');
  await expect(page.getByRole('button', { name: 'Previous Step', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  await expect(page.getByTestId('entropy-panel')).toContainText('0.940286');
  await expect(page.locator('.pseudocode [aria-current="step"]')).toContainText('H(S)');
  for (let i = 0; i < 15; i++) {
    if ((await page.getByTestId('current-event').innerText()).includes('BEST_ATTRIBUTE_SELECTED'))
      break;
    await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  }
  await expect(page.getByTestId('current-event')).toContainText('BEST_ATTRIBUTE_SELECTED');
  await expect(page.getByTestId('gain-panel')).toContainText('0.246750');
  await page.getByRole('combobox', { name: 'Xem phép chia thuộc tính' }).selectOption('outlook');
  await expect(page.getByTestId('calculation-context')).toContainText('node-0');
  await expect(page.getByTestId('calculation-context')).toContainText('outlook');
  await expect(page.getByTestId('calculation-context')).toContainText('14 mẫu');
  await expect(page.getByTestId('gain-calculation-steps').locator(':scope > li')).toHaveCount(4);
  await expect(page.getByTestId('partition-panel')).toContainText('IG(S, A) = H(S) − Σ');
  await expect(page.locator('.gain-branch-calculation')).toHaveCount(3);
  await expect(page.locator('.gain-branch-calculation').first()).toContainText('Sunny');
  await expect(page.locator('.gain-branch-calculation').first()).toContainText('log₂');
  await expect(page.locator('.gain-branch-calculation').first()).toContainText('0.970951');
  await expect(page.getByTestId('gain-calculation-steps')).toContainText('0.246750');
  await page.getByRole('combobox', { name: 'Xem phép chia thuộc tính' }).selectOption('humidity');
  await expect(page.getByTestId('calculation-context')).toContainText('humidity');
  await expect(page.locator('.gain-branch-calculation')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Xem phép chia thuộc tính' }).selectOption('outlook');
  await expect(page.getByTestId('partition-panel')).toContainText('0.693536');
  await expect(page.getByTestId('partition-panel')).toContainText('Sunny');
  await page.getByRole('button', { name: 'Previous Step', exact: true }).click();
  await expect(page.getByTestId('gain-panel')).toContainText(
    'Thuộc tính tốt nhất chỉ được công bố',
  );
  for (let i = 0; i < 10; i++) {
    if ((await page.getByTestId('current-event').innerText()).includes('node-1')) break;
    await page.getByRole('button', { name: 'Next Step', exact: true }).click();
  }
  await expect(page.getByTestId('calculation-context')).toContainText('node-1');
  await expect(page.getByTestId('calculation-context')).toContainText('5 mẫu');
  await expect(page.getByTestId('calculation-context')).toContainText('Chưa có thuộc tính được đánh giá');
  await expect(page.getByTestId('gain-calculation-steps')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await expect(page.getByTestId('gain-panel')).toContainText('0/4');
  await page.getByRole('combobox', { name: 'Playback Speed' }).selectOption('4');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect
    .poll(async () => page.getByTestId('step-counter').innerText())
    .not.toMatch(/^Bước 1\//);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await page.getByTestId('step-counter').innerText();
  await page.waitForTimeout(350);
  await expect(page.getByTestId('step-counter')).toHaveText(paused);
  const slider = page.getByRole('slider', { name: 'Execution Step' });
  await slider.focus();
  await slider.press('End');
  await expect(page.getByTestId('current-event')).toContainText('TRAINING_COMPLETED');
  await expect(page.getByTestId('training-completed')).toContainText('8 nút');
  await expect(page.locator('.react-flow__node')).toHaveCount(8);
  await page.getByRole('button', { name: 'Fit view', exact: true }).click();
  await page.locator('.id3-node').first().click();
  await expect(page.getByTestId('node-inspector')).toContainText('node-0');
  await expect(page.getByTestId('node-inspector')).toContainText('0.246750');
  await page.locator('.tree-canvas').screenshot({ path: `artifacts/screenshots/tree-${testInfo.project.name}.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `artifacts/screenshots/lab-${testInfo.project.name}.png`,
    fullPage: true,
  });
  const width = await page.evaluate(() => ({
    viewport: innerWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
  expect(errors).toEqual([]);
});

test('explorer exposes only supported datasets and handles empty data and XOR', async ({
  page,
}) => {
  await page.goto('/#/datasets');
  await expect(page.getByRole('heading', { name: 'Dataset Explorer', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Tìm mẫu' }).fill('Voi châu Phi');
  await expect(page.locator('.data-table tbody tr').first()).toContainText('Voi châu Phi');
  await expect(page.locator('.data-table tbody tr')).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption('benchmark/empty');
  await expect(page.getByText('Tập dữ liệu rỗng — không có mẫu để hiển thị.')).toBeVisible();
  await page.getByRole('button', { name: 'Mở trong Training Lab' }).click();
  const slider = page.getByRole('slider', { name: 'Execution Step' });
  await slider.focus();
  await slider.press('End');
  await expect(page.getByTestId('training-completed')).toContainText('1 nút');
  await expect(page.getByRole('link', { name: 'Giới hạn thuật toán', exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Chọn dataset' }).locator('option[value*="limitations"]')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Chọn dataset' }).locator('option[value="benchmark/conflicting"], option[value="benchmark/zero-gain"], option[value="benchmark/no-features"]')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Chọn dataset' }).selectOption('benchmark/xor');
  await expect(page.getByRole('combobox', { name: 'Chọn dataset' })).toHaveValue('benchmark/xor');
  await slider.focus();
  await slider.press('End');
  await expect(page.getByTestId('training-completed')).toContainText('7 nút');
  await page.getByRole('link', { name: 'Cây quyết định', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Decision Tree Viewer' })).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(7);
  await page.getByRole('button', { name: 'Fit view', exact: true }).click();
  await page.goto('/#/limitations');
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy trang này' })).toBeVisible();
});
