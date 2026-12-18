import { test, expect } from '@playwright/test';
import rawAnimals from '../../src/data/game/animals.json' with { type: 'json' };
import { binaryGameplay } from '../../src/data/schema/binary-gameplay.ts';
import { assertDataset } from '../../src/data/validation/validate.ts';
assertDataset(rawAnimals);
const animals = binaryGameplay(rawAnimals);

test('Master is available in all six worlds and solves a 32-object round', async ({ page }) => {
  test.setTimeout(60000);
  for (const domain of ['animals', 'technology', 'food', 'transport', 'careers', 'geography']) {
    await page.goto(`/#/worlds/${domain}/difficulty`);
    await expect(page.getByRole('button', { name: /Master/ })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Senior/ })).toBeEnabled();
  }
  await page.goto('/#/worlds/animals/difficulty');
  await page.getByRole('button', { name: /Master/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu hồ sơ', exact: true }).click();
  await expect(page.locator('.candidate')).toHaveCount(32);
  const label = await page.locator('.candidate summary > span:nth-child(2)').first().innerText();
  const target = animals.samples.find(s => s.label === label)!;
  await page.getByRole('button', { name: 'Tôi đã chọn xong' }).click();
  for (let i = 0; i < animals.features.length; i++) {
    if (await page.getByRole('button', { name: 'Đúng, đã tìm ra!' }).isVisible()) break;
    const question = await page.locator('.question-card h2').innerText();
    const feature = animals.features.find(f => f.question === question)!;
    const value = target.attributes[feature.key];
    await page.locator('.answer-option').filter({ has: page.locator('span', { hasText: new RegExp(`^${value}$`) }) }).click();
  }
  await expect(page.locator('.resolution-card h2')).toHaveText(label);
});

test('plays three real ID3 rounds, navigates results and starts again', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Bạn giữ bí mật/ })).toBeVisible();
  await page.screenshot({
    path: `artifacts/screenshots/home-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('link', { name: 'Bắt đầu suy luận' }).click();
  await page.locator('a[href="#/worlds/animals/difficulty"]').click();
  await expect(page.getByRole('button', { name: /Master/ })).toBeEnabled();
  await page.getByRole('button', { name: /Bắt đầu hồ sơ/ }).click();
  for (let round = 1; round <= 3; round++) {
    await expect(page.getByRole('heading', { name: 'Hãy nghĩ đến một đối tượng.' })).toBeVisible();
    const name = await page.locator('.candidate summary > span:nth-child(2)').first().innerText();
    const target = animals.samples.find((s) => s.label === name);
    expect(target).toBeDefined();
    if (!target) throw new Error('Displayed candidate is not in the gameplay dataset');
    await page.locator('.candidate summary').first().click();
    await expect(page.locator('.candidate[open] dl')).toBeVisible();
    await page.getByRole('button', { name: 'Tôi đã chọn xong' }).click();
    let solved = false;
    for (let step = 0; step <= animals.features.length; step++) {
      if (await page.getByRole('button', { name: 'Đúng, đã tìm ra!' }).isVisible()) {
        solved = true;
        break;
      }
      const question = await page.locator('.question-card h2').innerText();
      await expect(page.locator('.answer-option')).toHaveCount(2);
      await expect(page.locator('.answer-option span')).toHaveText(['Có', 'Không']);
      const feature = animals.features.find((f) => f.question === question);
      expect(feature).toBeDefined();
      const value = target!.attributes[feature!.key as keyof typeof target.attributes];
      const option = page
        .locator('.answer-option')
        .filter({ has: page.locator('span', { hasText: new RegExp(`^${value}$`) }) });
      await option.click();
    }
    expect(solved).toBe(true);
    await expect(page.locator('.resolution-card h2')).toHaveText(name);
    const steps = await page.locator('.trace-list li').count();
    await expect(page.locator('.game-tree-section .id3-node.highlighted')).toHaveCount(steps + 1);
    if (round === 1) {
      await page.getByRole('button', { name: 'Quay lại câu trước' }).click();
      await expect(page.locator('.answer-option').first()).toBeVisible();
      const question = await page.locator('.question-card h2').innerText();
      const feature = animals.features.find((f) => f.question === question)!;
      const value = target!.attributes[feature.key as keyof typeof target.attributes];
      await page
        .locator('.answer-option')
        .filter({ has: page.locator('span', { hasText: new RegExp(`^${value}$`) }) })
        .click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `artifacts/screenshots/arena-${testInfo.project.name}.png`,
        fullPage: true,
      });
    }
    await page.getByRole('button', { name: 'Đúng, đã tìm ra!' }).click();
    if (round < 3) await page.getByRole('button', { name: 'Sang vòng tiếp theo' }).click();
  }
  await page.getByRole('link', { name: 'Xem báo cáo hồ sơ' }).click();
  await expect(page.getByRole('heading', { name: '3/3 kết quả được bạn xác nhận' })).toBeVisible();
  await expect(page.locator('.result-rounds > div')).toHaveCount(3);
  await page.screenshot({
    path: `artifacts/screenshots/results-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Chơi lại lĩnh vực này' }).click();
  await expect(page.getByRole('heading', { name: 'Hãy nghĩ đến một đối tượng.' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('handles direct routes, disabled levels, independent tabs and mobile algorithm panel', async ({
  page,
  context,
  isMobile,
}) => {
  await page.goto('/#/game');
  await expect(page.getByRole('heading', { name: 'Chưa có hồ sơ đang chơi' })).toBeVisible();
  await page.goto('/#/worlds/technology/difficulty');
  await expect(page.getByRole('button', { name: /Senior/ })).toBeEnabled();
  await page.getByRole('button', { name: 'Bắt đầu hồ sơ' }).click();
  const other = await context.newPage();
  await other.goto('/#/game');
  await expect(other.getByRole('heading', { name: 'Chưa có hồ sơ đang chơi' })).toBeVisible();
  await other.close();
  await page.getByRole('button', { name: 'Tôi đã chọn xong' }).click();
  if (isMobile) {
    await page.getByRole('button', { name: 'Thuật toán', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Góc nhìn thuật toán' })).toBeVisible();
    await expect(page.locator('.question-card')).not.toBeVisible();
    await page.getByRole('button', { name: 'Chơi suy luận' }).click();
  }
  await page.getByRole('link', { name: 'Tổng quan' }).click();
  await page.getByRole('link', { name: 'Tiếp tục hồ sơ' }).click();
  await expect(page.locator('.answer-option').first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Chưa có hồ sơ đang chơi' })).toBeVisible();
  await page.goto('/#/worlds/does-not-exist/difficulty');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy lĩnh vực' })).toBeVisible();
  await page.goto('/#/invalid');
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy trang này' })).toBeVisible();
  const width = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(width.document).toBeLessThanOrEqual(width.viewport);
});

test('supports keyboard navigation, the guide and responsive world selection', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Bạn giữ bí mật/ })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await page.goto('/#/guide');
  await expect(page.getByRole('heading', { name: 'Tò mò là đủ để bắt đầu.' })).toBeVisible();
  await page.getByRole('link', { name: 'Mở hồ sơ đầu tiên' }).click();
  await expect(page.locator('.world-card')).toHaveCount(6);
  if (!isMobile)
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 1000 });
      const layout = await page.evaluate(() => ({
        viewport: innerWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(layout.document).toBeLessThanOrEqual(layout.viewport);
      await expect(page.locator('.world-card').first()).toBeVisible();
    }
});
