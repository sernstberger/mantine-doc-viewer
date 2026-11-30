// Marking up a page without a pointer: the keyboard path to placing a mark. Markup is opened with
// focus() and Enter because WebKit does not focus a button on click
import type { Page } from '@playwright/test';
import { openPdf } from './support/doc';
import { expect, test } from './support/story';

const FOLIO = 'apps-folio--folio';

const layer = (page: Page, tool: string, pageNumber: number) =>
  page.getByRole('application', { name: `${tool} on page ${pageNumber}` });

async function pickHighlight(page: Page) {
  await openPdf(page, FOLIO);
  await page.getByRole('button', { name: 'Markup' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Highlight' }).click();
  await expect(page.getByRole('button', { name: 'Highlight' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
}

test('arrows and Enter place a highlight on the focused page', async ({ page }) => {
  await pickHighlight(page);
  const first = layer(page, 'Highlight', 1);
  await first.focus();
  await expect(first).toBeFocused();
  await expect(first.locator('[data-markup-caret]')).toBeAttached();
  await expect(first.locator('[data-mark]')).toHaveCount(0);

  // Enter starts the mark at the cursor, arrows stretch it, Enter finishes it
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Highlight started' })).toBeAttached();
  for (let step = 0; step < 6; step++) {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(first.locator('[data-mark="highlight"]')).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'Highlight added' })).toBeAttached();
  // Screen readers can review the page's marks
  await expect(page.getByRole('list', { name: 'Page 1: 1 mark' })).toHaveText('Highlight');
  // Focus stays on the page, ready for the next mark
  await expect(first).toBeFocused();
  await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled();

  // The mark has real size on screen
  const box = (await first.locator('[data-mark="highlight"]').boundingBox())!;
  expect(box.width).toBeGreaterThan(20);
  expect(box.height).toBeGreaterThan(5);

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(first.locator('[data-mark]')).toHaveCount(0);
});

test('Escape drops the mark being drawn', async ({ page }) => {
  await pickHighlight(page);
  const first = layer(page, 'Highlight', 1);
  await first.focus();

  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByRole('status').filter({ hasText: 'Highlight started' })).toBeAttached();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('status').filter({ hasText: 'Mark cancelled' })).toBeAttached();
  await expect(first.locator('[data-mark]')).toHaveCount(0);
  await expect(first).toBeFocused();
});

test('the current page is the one tab stop, and Page Down moves to the next page', async ({
  page,
}) => {
  await pickHighlight(page);
  const first = layer(page, 'Highlight', 1);
  const second = layer(page, 'Highlight', 2);
  await expect(first).toHaveAttribute('tabindex', '0');
  await expect(second).toHaveAttribute('tabindex', '-1');

  await first.focus();
  await page.keyboard.press('PageDown');
  await expect(second).toBeFocused();
  await expect(second).toBeInViewport();
  await page.keyboard.press('PageUp');
  await expect(first).toBeFocused();

  // One Tab leaves the pages: the other pages' layers are no tab stops
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('role'));
  expect(focused).not.toBe('application');
});

test('Save keeps focus while saving, so Escape closes only the bar and the save finishes', async ({
  page,
}) => {
  await openPdf(page, 'docviewermarkup--in-modal');
  await page.getByRole('button', { name: 'Markup' }).focus();
  await page.keyboard.press('Enter');
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toHaveAttribute('data-loading', 'true');
  await expect(save).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('toolbar', { name: 'Markup' })).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Contract' })).toBeVisible();

  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Saved 1 times')).toBeVisible();
});
