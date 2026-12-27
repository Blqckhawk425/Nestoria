import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
export const Toast = createContext<(message: string, bad?: boolean) => void>(() => {});
/** Runs an action once at a time and reports failures in plain words. */
export function useAction() {
  const toast = useContext(Toast), [busy, set] = useState(false), lock = useRef(false);
  const go = async (fn: () => Promise<unknown>) => { if (lock.current) return; lock.current = true; set(true); try { await fn(); } catch (e) { toast((e as Error).message, true); } finally { lock.current = false; set(false); } };
  return [busy, go] as const;
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onClose={onClose} aria-label={title}><header className="row between"><h2>{title}</h2><button className="quiet" onClick={() => ref.current?.close()}>Close</button></header>{children}</dialog>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>; }
export const Notice = ({ level, children }: { level: 'error' | 'warning' | 'info'; children: ReactNode }) => <p className={`notice ${level}`}>{children}</p>;
