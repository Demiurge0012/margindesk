import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const shots = process.env.MARGINDESK_SCREENSHOT_DIR || 'test-results/screenshots';

test('owner can close out a job, queue a reminder, and keep synthetic state after reload', async ({ page }) => {
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Good morning. Here’s what is stuck.' })).toBeVisible();
  await mkdir(shots, { recursive: true }); await page.screenshot({ path: `${shots}/owner-overview-desktop.png`, fullPage: true });
  await page.getByRole('button', { name: 'Cash & closeout', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare invoice →', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('No external action yet.');
  await page.getByRole('button', { name: 'Record invoice as issued' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review and approve →' }).click();
  await page.getByRole('button', { name: 'Record invoice as issued' }).click();
  await expect(page.getByText('Draft invoices awaiting approval')).toHaveCount(0);
  await expect(page.getByText('INV-1055', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Prepare reminder →' }).first().click();
  await expect(page.getByRole('textbox', { name: 'Draft message' })).toContainText('$8,760');
  await page.getByRole('textbox', { name: 'Draft message' }).fill('Hello Eastside Grocers, invoice INV-1048 for $8,760 is past due. Please send a payment status update. Office-reviewed edits.');
  await page.getByRole('button', { name: 'Queue payment reminder', exact: true }).click();
  await page.reload(); await page.getByRole('button', { name: 'Cash & closeout', exact: true }).click(); await expect(page.getByText('INV-1055', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Review queued reminder →' }).click();
  await expect(page.getByRole('textbox', { name: 'Draft message' })).toContainText('Office-reviewed edits.');
  await page.getByRole('button', { name: 'Close draft' }).click();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByText('Ready to invoice', { exact: true }).locator('..').locator('strong')).toHaveText('$0');
});

test('receiving parts moves the linked job through dispatch with approvals', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Parts & purchasing', exact: true }).click();
  const dialogMessages: string[] = []; page.on('dialog', async (dialog) => { dialogMessages.push(dialog.message()); await dialog.accept(); });
  await page.getByRole('button', { name: 'Record received →' }).first().click();
  await expect(dialogMessages[0]).toContain('Verify physical receipt');
  await expect(page.getByText('Job unblocked', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.getByText('JOB-2382', { exact: true }).first()).toBeVisible();
  await page.locator('.request-card').filter({ hasText: 'JOB-2382' }).getByRole('button', { name: 'Assign recommended slot' }).click();
  await expect(page.locator('.section-badge').filter({ hasText: '2 queued' })).toBeVisible();
  await expect(page.getByText('No live schedule', { exact: false })).toBeVisible();
  await page.screenshot({ path: `${shots}/dispatch-linked-workflow.png`, fullPage: true });
});

test('profitability, estimates, connections, and mobile review stay honest and usable', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Agreements', exact: true }).click();
  const lossMaking = page.locator('.agreement-table .tr').filter({ hasText: 'AGR-103' });
  await expect(lossMaking).toContainText('-17.1%'); await expect(lossMaking).toContainText('$21,300');
  await page.getByRole('button', { name: 'Review proposal →' }).first().click();
  await expect(page.getByRole('textbox', { name: 'Draft message' })).toContainText('Internal proposal only — not a customer notice.');
  await page.getByRole('button', { name: 'Queue management review' }).click();
  await expect(page.getByText('Review queued', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Estimates', exact: true }).click();
  await page.getByRole('button', { name: 'Review follow-up →' }).first().click();
  await page.getByRole('button', { name: 'Queue estimate follow-up' }).click();
  await expect(page.getByText('Follow-up queued', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Connections & controls' }).click();
  await expect(page.getByText('Static demo · all services disconnected')).toBeVisible();
  await expect(page.getByText('Not connected', { exact: true })).toHaveCount(4);
  await page.setViewportSize({ width: 390, height: 844 }); await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Good morning. Here’s what is stuck.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await mkdir(shots, { recursive: true }); await page.screenshot({ path: `${shots}/owner-overview-mobile.png`, fullPage: true });
  await page.getByRole('button', { name: 'Cash & closeout', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare invoice →' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `${shots}/mobile-approval.png`, fullPage: true });
});
