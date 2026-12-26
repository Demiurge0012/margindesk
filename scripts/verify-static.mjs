import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  const relative = pathname.replace(/^\/margindesk\/?/, '') || 'index.html';
  if (relative.includes('..')) { res.writeHead(400).end(); return; }
  const file = join('docs', relative);
  try { const body = await readFile(file); res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404).end('Not found'); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = server.address();
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/margindesk/`;
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = []; const failures = []; const remoteRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  page.on('request', (request) => { if (request.url().startsWith('http') && !request.url().startsWith(base)) remoteRequests.push(request.url()); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Good morning. Here’s what is stuck.' })).toBeVisible();
  await page.getByRole('button', { name: 'Cash & closeout', exact: true }).click();
  await expect(page.getByText('INV-1048', { exact: true }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]); expect(failures).toEqual([]); expect(remoteRequests).toEqual([]);
  console.log(JSON.stringify({ productionPage: 'rendered', title: await page.title(), assetErrors: failures, pageErrors: errors, remoteRequests, mobileHorizontalOverflow: false }, null, 2));
} finally { await browser.close(); await new Promise((resolve) => server.close(resolve)); }
