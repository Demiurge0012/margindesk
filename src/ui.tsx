import type { ReactNode } from 'react';
import type { Area } from './types';
import { AREA_LABELS } from './types';

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    cash: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h5M16 15h1"/></>,
    estimate: <><path d="M5 3h11l3 3v15H5zM15 3v5h4M8 12h8M8 16h5"/></>,
    parts: <><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
    agreement: <><path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h3M14 16l2 2 4-5"/></>,
    dispatch: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M14 14h2M8 17h2"/></>,
    arrow: <><path d="M4 12h16M14 6l6 6-6 6"/></>, close: <path d="m6 6 12 12M6 18 18 6"/>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H4v13h4"/></>,
    download: <><path d="M12 3v13M7 11l5 5 5-5M4 20h16"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></>,
    check: <path d="m5 12 4 4L19 6"/>, alert: <><path d="m12 3 10 18H2zM12 9v5M12 17v.1"/></>,
  };
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
export function ViewHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="view-header"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action && <div className="view-action">{action}</div>}</div>;
}
export function SectionHeader({ title, detail, badge }: { title: string; detail?: string; badge?: string }) {
  return <div className="section-header"><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{badge && <span className="section-badge">{badge}</span>}</div>;
}
export function Status({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'queued' }) {
  return <span className={`status ${tone}`}><i />{children}</span>;
}
export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><Icon name="check" size={26}/><h3>{title}</h3><p>{detail}</p></div>;
}
export function AreaLabel({ area }: { area: Area }) { return <span className={`area-label ${area}`}>{AREA_LABELS[area]}</span>; }
