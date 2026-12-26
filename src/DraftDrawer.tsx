import { useEffect, useRef, useState } from 'react';
import type { DraftMessage } from './types';
import { Icon } from './ui';

export async function copyText(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const input = document.createElement('textarea'); input.value = text; document.body.appendChild(input); input.select(); document.execCommand('copy'); input.remove();
  }
}
export function DraftDrawer({ draft, onClose, onCommit, notify }: { draft: DraftMessage; onClose: () => void; onCommit: (body: string) => void; notify: (message: string) => void }) {
  const [body, setBody] = useState(draft.body);
  const drawerRef = useRef<HTMLElement>(null); const closeRef = useRef(onClose); closeRef.current = onClose;
  const [accessCode, setAccessCode] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const assistEnabled = import.meta.env.VITE_LIVE_ASSIST === 'true';
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null; const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { closeRef.current(); return; }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const elements = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]'));
      const first = elements[0]; const last = elements[elements.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !drawerRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handler);
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  async function refineWithAi() {
    if (accessCode.length < 12) { notify('Enter the private workspace access code for live AI drafting.'); return; }
    setAiBusy(true);
    try {
      const response = await fetch('/api/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: draft.kind, subject: draft.subject, body, recipient: draft.recipient, accessCode }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'AI drafting failed.');
      setBody(result.body); notify('AI wording applied. Review every fact before queuing.');
    } catch (error) { notify(error instanceof Error ? error.message : 'AI drafting failed; original wording is preserved.'); }
    finally { setAiBusy(false); }
  }
  return <div className="overlay"><section ref={drawerRef} className="draft-drawer" role="dialog" aria-modal="true" aria-label={draft.title}>
    <div className="drawer-head"><div><span className="eyebrow">Review before anything happens</span><h2>{draft.title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close draft"><Icon name="close"/></button></div>
    <div className="approval-note"><Icon name="alert" size={19}/><p><strong>No external action yet.</strong> This demo only records an approval in its synthetic workflow. It does not send mail, issue an accounting invoice, or contact staff.</p></div>
    <dl className="draft-meta"><div><dt>To</dt><dd>{draft.recipient}</dd></div><div><dt>Subject</dt><dd>{draft.subject}</dd></div></dl>
    <label className="message-label">Editable draft<textarea autoFocus aria-label="Draft message" value={body} onChange={(e) => setBody(e.target.value)} rows={14}/></label>
    {assistEnabled && <div className="assist-box"><h3>Optional live AI wording</h3><p>Uses only the facts in this draft. Provider charges and processing apply when configured.</p><input aria-label="Workspace access code" type="password" placeholder="Private workspace access code" value={accessCode} onChange={(e) => setAccessCode(e.target.value)} autoComplete="off"/><button className="button secondary" onClick={refineWithAi} disabled={aiBusy}>{aiBusy ? 'Refining…' : 'Refine wording with AI'}</button></div>}
    {!assistEnabled && <p className="template-note">Template drafting active · optional live AI is disconnected on the static demo.</p>}
    <div className="drawer-actions"><button className="button secondary" onClick={async () => { await copyText(`To: ${draft.recipient}\nSubject: ${draft.subject}\n\n${body}`); notify('Draft copied. It still has not been sent.'); }}><Icon name="copy" size={17}/> Copy draft</button><button className="button primary" onClick={() => { if (!body.trim()) { notify('Draft text is required.'); return; } onCommit(body.trim()); }}>{draft.actionLabel}<Icon name="arrow" size={17}/></button></div>
  </section></div>;
}
