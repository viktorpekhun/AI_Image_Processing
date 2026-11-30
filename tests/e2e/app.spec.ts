import { expect, test, type Download, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Every test starts from a fresh page in English (the UI language is remembered in localStorage).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-init')) {
      localStorage.setItem('hrc.locale', 'en');
      sessionStorage.setItem('e2e-init', '1');
    }
  });
  await page.goto('/#/dataset');
});

const main = (page: Page) => page.locator('main');
const rail = (page: Page) => page.locator('aside').first();

async function generate(page: Page, perClass = 120, seed = 42) {
  await page.goto('/#/dataset');
  for (const c of ['Normal', 'Tachycardia', 'Bradycardia']) await page.getByLabel(c, { exact: true }).fill(String(perClass));
  await page.getByLabel('Random seed').fill(String(seed));
  await page.getByRole('button', { name: 'Generate dataset' }).click();
  await expect(main(page)).toContainText(`${(perClass * 3).toLocaleString('en-US')} sequences, generated`);
}

async function train(page: Page, epochs = 2000) {
  await page.goto('/#/training');
  await page.getByLabel('Epochs (max)').fill(String(epochs));
  await rail(page).getByRole('button', { name: /^Train network/ }).click();
  await expect(rail(page).getByRole('button', { name: /^Train network/ })).toBeVisible({ timeout: 120_000 });
  await expect(main(page)).toContainText('Test accuracy');
}

const text = async (d: Download) => readFileSync((await d.path())!, 'utf8');
async function save(page: Page, name: string | RegExp, scope = page.getByRole('group', { name: 'Save' })) {
  const [d] = await Promise.all([page.waitForEvent('download'), scope.getByRole('button', { name, exact: typeof name === 'string' }).click()]);
  return d;
}

test('TC-01 pages that cannot be used yet explain why and link onward', async ({ page }) => {
  await expect(main(page)).toContainText('No dataset yet');
  await page.getByRole('link', { name: /Training/ }).click();
  await expect(main(page)).toContainText('No dataset to train on');
  await page.getByRole('link', { name: /Classify/ }).click();
  await expect(main(page)).toContainText('No trained model yet');
  await main(page).getByRole('link', { name: 'Go to Dataset' }).click();
  await expect(page).toHaveURL(/#\/dataset$/);
});

test('TC-02 main flow: generate, train, classify the three example rhythms', async ({ page }) => {
  await generate(page);
  await expect(main(page)).toContainText('RR1, ms');
  await train(page);
  const accuracy = Number((await main(page).getByText(/^\d+\.\d%$/).first().innerText()).replace('%', ''));
  expect(accuracy).toBeGreaterThan(80);
  await page.goto('/#/classify');
  for (const cls of ['Normal', 'Tachycardia', 'Bradycardia']) {
    await rail(page).getByRole('button', { name: cls, exact: true }).click();
    await rail(page).getByRole('button', { name: 'Classify rhythm' }).click();
    await expect(main(page).locator('p').filter({ hasText: /^(Normal|Tachycardia|Bradycardia)$/ })).toHaveText(cls);
  }
});

test('TC-03 progress bar and timer follow the job; model cannot be saved before training ends', async ({ page }) => {
  await generate(page);
  await expect(page.getByRole('progressbar', { name: 'Generation progress' })).toHaveAttribute('aria-valuenow', '100');
  await page.goto('/#/training');
  await expect(page.getByRole('button', { name: 'Model JSON' })).toBeDisabled();
  await page.getByLabel('Epochs (max)').fill('8000');
  await rail(page).getByRole('button', { name: /^Train network/ }).click();
  const bar = page.getByRole('progressbar', { name: 'Training progress' });
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Model JSON' })).toBeDisabled();
  await expect(bar).toHaveAttribute('aria-valuenow', '100', { timeout: 120_000 });
  await expect(rail(page)).toContainText(/Training time\s*\d/);
  await expect(page.getByRole('button', { name: 'Model JSON' })).toBeEnabled();
});

test('TC-04 results are saved in every offered format', async ({ page }) => {
  await generate(page, 50);
  const csv = await text(await save(page, 'CSV'));
  expect(csv.startsWith('﻿id,rr1_ms')).toBe(true);
  expect(csv.trim().split('\r\n')).toHaveLength(151);
  expect(JSON.parse(await text(await save(page, 'JSON'))).samples).toHaveLength(150);
  const png = await save(page, 'Save PNG', main(page));
  expect(readFileSync((await png.path())!).subarray(1, 4).toString()).toBe('PNG');
  await train(page, 500);
  const model = JSON.parse(await text(await save(page, 'Model JSON')));
  expect(model.featureSpec.count).toBe(7);
  expect(model.network.layers).toBeTruthy();
  expect(await text(await save(page, 'Curve CSV'))).toContain('epoch,training_error');
  expect(await text(await save(page, 'Metrics CSV'))).toContain('precision');
  await page.getByRole('button', { name: /^Logs/ }).click();
  expect(await text(await save(page, 'Save TXT', page.locator('#log-drawer')))).toContain('Training finished');
});

test('TC-05 a saved dataset loads back; a wrong or partly broken file is handled', async ({ page }) => {
  await generate(page, 20);
  const saved = await save(page, 'CSV');
  const input = page.locator('input[type=file]');
  // Re-select under another name: a browser ignores choosing the very same file again.
  await input.setInputFiles({ name: 'reloaded.csv', mimeType: 'text/csv', buffer: readFileSync((await saved.path())!) });
  await expect(main(page)).toContainText('60 sequences, loaded from reloaded.csv');
  // Unsupported format: the current dataset stays, the log explains why.
  await input.setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('not a dataset') });
  await expect(main(page)).toContainText('60 sequences, loaded from reloaded.csv');
  await page.getByRole('button', { name: /^Logs/ }).click();
  await expect(page.locator('#log-drawer')).toContainText('Could not load "photo.png": unsupported file type');
  await page.keyboard.press('Escape');
  // Invalid rows are skipped, valid ones are loaded.
  const csv = 'rr1,rr2,rr3,rr4,label\n800,810,820,830,normal\n450,440,455,445,tachycardia\n10,10,10,10,normal\n';
  await input.setInputFiles({ name: 'partly-broken.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(main(page)).toContainText('2 sequences, loaded from partly-broken.csv');
  await page.getByRole('button', { name: /^Logs/ }).click();
  await expect(page.locator('#log-drawer')).toContainText('1 invalid rows skipped');
});

test('TC-06 invalid parameters are rejected with a message and block the action', async ({ page }) => {
  for (const c of ['Normal', 'Tachycardia', 'Bradycardia']) await page.getByLabel(c, { exact: true }).fill('0');
  await expect(rail(page)).toContainText('Enter at least one sequence to generate.');
  await expect(page.getByRole('button', { name: 'Generate dataset' })).toBeDisabled();
  await page.getByLabel('Normal', { exact: true }).fill('50001');
  await expect(rail(page)).toContainText('Must be between 0 and 50,000');
  await page.getByLabel('Random seed').fill('abc');
  await expect(rail(page)).toContainText('Must be a whole number');

  await generate(page, 30);
  await page.goto('/#/training');
  await page.getByLabel('Learning rate').fill('1');
  await expect(rail(page)).toContainText('Must be between 0.001 and 0.99');
  await page.getByLabel('Epochs (max)').fill('0');
  await expect(rail(page)).toContainText('Must be between 1 and 100,000');
  await expect(rail(page).getByRole('button', { name: /^Train network/ })).toBeDisabled();
});

test('TC-07 boundary values: smallest trainable dataset and the 0.99 learning rate', async ({ page }) => {
  await generate(page, 2); // 2 per class: one for training, one for testing
  await page.goto('/#/training');
  await page.getByLabel('Learning rate').fill('0.99');
  await train(page, 200);
  await expect(main(page)).toContainText('of 3 correct');
  await page.getByRole('button', { name: /^Logs/ }).click();
  await expect(page.locator('#log-drawer')).not.toContainText('Training failed');
});

test('TC-08 the largest allowed dataset (150 000 sequences) is displayed (regression)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await generate(page, 50000);
  await page.getByRole('button', { name: 'Dataset details' }).click();
  await expect(page.getByRole('dialog', { name: 'Dataset details' })).toContainText('150,000');
  expect(errors).toEqual([]);
});

test('TC-09 training needs at least two classes; changing them after training warns', async ({ page }) => {
  await generate(page, 30);
  await train(page, 300);
  await page.getByRole('checkbox').nth(0).uncheck();
  await expect(main(page)).toContainText('The class selection changed since this model was trained');
  await page.getByRole('checkbox').nth(1).uncheck();
  await expect(rail(page)).toContainText('Select at least two classes that contain data.');
  await expect(rail(page).getByRole('button', { name: /^Train network/ })).toBeDisabled();
});

test('TC-10 cancelling keeps the previous model; training can be run again', async ({ page }) => {
  await generate(page, 60);
  await train(page, 300);
  const before = await main(page).innerText();
  await page.getByLabel('Epochs (max)').fill('50000');
  await rail(page).getByRole('button', { name: /^Train network/ }).click();
  await rail(page).getByRole('button', { name: 'Cancel training' }).click();
  await expect(rail(page).getByRole('button', { name: /^Train network/ })).toBeVisible({ timeout: 5000 });
  await expect(main(page)).toContainText('Test accuracy');
  expect(await main(page).innerText()).toContain(before.match(/Model trained on[^\n]*/)![0]);
  await train(page, 300);
  await page.getByRole('button', { name: /^Logs/ }).click();
  await expect(page.locator('#log-drawer')).toContainText('Training cancelled at epoch');
});

test('TC-11 a new dataset discards the old model', async ({ page }) => {
  await generate(page, 30);
  await train(page, 300);
  await generate(page, 40, 7);
  await page.goto('/#/classify');
  await expect(main(page)).toContainText('No trained model yet');
});

test('TC-12 log sidebar: unread count, filter, closing with Esc', async ({ page }) => {
  await generate(page, 10);
  const button = page.getByRole('button', { name: /^Logs/ });
  await expect(button).toContainText(/\d/);
  await button.click();
  const drawer = page.locator('#log-drawer');
  await expect(drawer).toContainText('Generated 30 sequences');
  await page.getByLabel('Filter log by level').selectOption('error');
  await expect(drawer).toContainText('No entries for this filter');
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveAttribute('inert', '');
  await expect(button).toHaveText('Logs');
});

test('TC-13 language switch translates the UI and is remembered', async ({ page }) => {
  await page.getByLabel('Language').selectOption('uk');
  await expect(page.locator('header')).toContainText('Класифікатор серцевого ритму');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await page.reload();
  await expect(page.locator('header')).toContainText('Набір даних');
  await page.getByLabel('Мова').selectOption('en');
  await expect(page.locator('header')).toContainText('Heart Rhythm Classifier');
});

test('TC-14 phone width: no horizontal scrolling, all tabs visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await generate(page, 30);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const tabs = page.getByRole('navigation').getByRole('link');
  await expect(tabs).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(tabs.nth(i)).toBeInViewport({ ratio: 1 });
});
