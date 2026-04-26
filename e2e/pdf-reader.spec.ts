import { expect, test, type Page } from 'playwright/test';
import path from 'node:path';

const tinyPdfPath = path.join(process.cwd(), 'e2e/fixtures/tiny.pdf');

async function disableAutoBookmarkFirstPage(page: Page) {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Reader preferences' })).toBeVisible();

  const autoBookmark = page.getByRole('checkbox', { name: /auto-bookmark first page/i });
  if (await autoBookmark.isChecked()) {
    await autoBookmark.uncheck();
    await expect(autoBookmark).not.toBeChecked();
    await expect(page.getByRole('status')).toContainText('Settings saved.');
  }
}

test.describe.serial('PDF reader workflows', () => {
  test('imports, persists progress and bookmarks, supports keyboard controls, and deletes cleanly', async ({
    page,
  }) => {
    await disableAutoBookmarkFirstPage(page);

    await page.goto('/');
    await page.getByRole('link', { name: 'Import a PDF' }).first().click();
    await expect(page.getByRole('heading', { name: 'Drag PDFs here' })).toBeVisible();

    await page.getByLabel('Choose PDF files').setInputFiles(tinyPdfPath);
    await expect(page.getByText('Imported tiny.')).toBeVisible();
    await page.getByRole('link', { name: 'Back to library' }).click();

    await expect(page.getByRole('heading', { name: 'Local PDFs' })).toBeVisible();
    await expect(page.getByRole('listitem', { name: 'tiny' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('listitem', { name: 'tiny' })).toBeVisible();

    await page
      .getByRole('listitem', { name: 'tiny' })
      .getByRole('link', { name: 'Open reader' })
      .click();
    await expect(page.getByRole('heading', { name: 'tiny' })).toBeVisible();
    await expect(page.getByText('Page 1 / 2')).toBeVisible();

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText('Page 2 / 2')).toBeVisible();
    await page.waitForTimeout(700);

    await page.reload();
    await expect(page.getByRole('heading', { name: 'tiny' })).toBeVisible();
    await expect(page.getByText('Page 2 / 2')).toBeVisible();

    await page.getByRole('button', { name: 'Previous page' }).click();
    await expect(page.getByText('Page 1 / 2')).toBeVisible();
    await page.getByRole('button', { name: 'Bookmark page 1' }).click();
    await expect(page.getByRole('button', { name: 'Bookmark page 1' })).toHaveText('Bookmarked');

    await page.getByRole('link', { name: 'Bookmarks' }).click();
    await expect(page.getByRole('heading', { name: 'Saved pages' })).toBeVisible();
    await expect(page.getByText('Title page', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: /open bookmark title page/i }).click();
    await expect(page).toHaveURL(/\/reader\/.+\?page=1$/);
    await expect(page.getByText('Page 1 / 2')).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('Page 2 / 2')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByText('Page 1 / 2')).toBeVisible();

    await page.getByRole('button', { name: 'Next page' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Page 2 / 2')).toBeVisible();

    await page.getByRole('link', { name: 'Library' }).click();
    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('listitem', { name: 'tiny' }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('listitem', { name: 'tiny' })).toBeHidden();
    await expect(page.getByText('Imported PDFs will appear here')).toBeVisible();

    await page.getByRole('link', { name: 'Bookmarks' }).click();
    await expect(page.getByText('Bookmarks help you jump back')).toBeVisible();
  });

  for (const width of [390, 768, 1024, 1440]) {
    test(`keeps critical controls reachable at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');

      await expect(page.getByRole('link', { name: 'Import a PDF' }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: 'Library' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Import', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Bookmarks' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    });
  }
});
