import { demoData } from './demo';
import type { ShopData } from './types';
const KEY = 'margindesk-demo-v1';
export function loadShop(): ShopData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(demoData);
    const parsed = JSON.parse(raw) as ShopData;
    return parsed.version === 1 && Array.isArray(parsed.jobs) && Array.isArray(parsed.invoices) ? parsed : structuredClone(demoData);
  } catch { return structuredClone(demoData); }
}
export function saveShop(data: ShopData): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* Demo stays usable in memory if storage is blocked. */ }
}
