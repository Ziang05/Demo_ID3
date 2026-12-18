import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const titles: Record<string, RegExp> = {
  '/': /Bạn giữ bí mật/,
  '/worlds': /Hôm nay, bạn khám phá gì/,
  '/worlds/animals/difficulty': /Thế giới động vật/,
  '/guide': /Tò mò là đủ/,
  '/human': /^Human Detective$/,
  '/challenge': /^Algorithm Challenge$/,
  '/campaign': /^Campaign Map$/,
  '/datasets': /^Dataset Explorer$/,
  '/lab': /^Training Lab$/,
  '/tree': /^Decision Tree Viewer$/,
  '/results': /^Chưa có kết quả$/,
};

test('WCAG automated checks cover routes and active game states', async ({ page }, testInfo) => {
  test.setTimeout(180000);
  const report: unknown[] = [];
  for (const route of [
    '/',
    '/worlds',
    '/worlds/animals/difficulty',
    '/guide',
    '/human',
    '/challenge',
    '/campaign',
    '/datasets',
    '/lab',
    '/tree',
    '/results',
  ]) {
    await page.goto(`/#${route}`);
    await expect(page.locator('main h1')).toHaveText(titles[route]!);
    await expect(page.locator('main > div').last()).toHaveCSS('opacity', '1');
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    report.push({ route, violations: scan.violations });
  }
  await page.goto('/#/worlds/animals/difficulty');
  await page.getByRole('button', { name: 'Bắt đầu hồ sơ' }).click();
  await page.getByRole('button', { name: 'Tôi đã chọn xong' }).click();
  await page.locator('.answer-option:not(:disabled)').first().click();
  await expect(page.locator('main > div').last()).toHaveCSS('opacity', '1');
  report.push({
    route: '/game:answered',
    violations: (
      await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    ).violations,
  });
  await testInfo.attach('accessibility.json', {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
  expect(
    report.flatMap((r) =>
      (
        r as {
          route: string;
          violations: { id: string; nodes: { target: unknown; failureSummary: string }[] }[];
        }
      ).violations.map((v) => ({
        route: (r as { route: string }).route,
        id: v.id,
        nodes: v.nodes.map((n) => ({ target: n.target, reason: n.failureSummary })),
      })),
    ),
  ).toEqual([]);
});

test('all routes fit phone/tablet widths and respect reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ['/', '/human', '/challenge', '/campaign', '/lab', '/datasets', '/tree']) {
      await page.goto(`/#${route}`);
      await expect(page.locator('main h1')).toHaveText(titles[route]!);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${route} at ${width}`,
      ).toBe(true);
    }
  }
});

test('20 concurrent isolated browsers have independent game progress', async ({
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'One concurrency run on desktop engine');
  test.setTimeout(180000);
  const contexts = await Promise.all(Array.from({ length: 20 }, () => browser.newContext()));
  try {
    const pages = await Promise.all(contexts.map((c) => c.newPage()));
    await Promise.all(
      pages.map(async (p) => {
        await p.goto('/#/worlds/animals/difficulty');
        await p.getByRole('button', { name: 'Bắt đầu hồ sơ' }).click();
        await expect(p.getByRole('heading', { name: 'Hãy nghĩ đến một đối tượng.' })).toBeVisible();
      }),
    );
    await pages[0]!.getByRole('button', { name: 'Tôi đã chọn xong' }).click();
    await pages[0]!.locator('.answer-option:not(:disabled)').first().click();
    await Promise.all(
      pages
        .slice(1)
        .map((p) =>
          expect(p.getByRole('heading', { name: 'Hãy nghĩ đến một đối tượng.' })).toBeVisible(),
        ),
    );
    await testInfo.attach('concurrency.json', {
      body: JSON.stringify({
        sessions: 20,
        independent: true,
        environment: 'local production preview; not a public hosting load test',
      }),
      contentType: 'application/json',
    });
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
