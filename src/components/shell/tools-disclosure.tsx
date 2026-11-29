// Phone tools disclosure: below 768px the tertiary header tools (Charts verifier, Calc
// Sheet, Guide, Share) collapse behind one `▾` pill so the masthead keeps a single compact
// action row (DESIGN.md "compact 36px header buttons" → REVIEW.md masthead ≤165px).
// Above 768px — and in jsdom, where matchMedia is absent — the same nodes render inline,
// so the desktop DOM and every testid-clicking unit test are untouched. Exactly ONE
// instance of each node exists at any width (the breakpoint swaps placement, never
// duplicates). Closed state reuses the house zero-surface class on the CONTAINER only;
// the open popover keeps full a11y. The open popover is position:fixed with a
// JS-measured anchor: the actions rail is an overflow-x:auto scroll container, which
// would clip an absolutely-positioned popover hanging below it (caught by the R8
// invariant-7 screenshot pass).
import React, { useEffect, useRef, useState } from 'react';
import { useEscapeClose } from '../../hooks/use-escape-close';

const PHONE_QUERY = '(max-width: 767px)';

function useIsPhoneViewport(): boolean {
  const [phone, setPhone] = useState<boolean>(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(PHONE_QUERY);
    const onChange = (e: MediaQueryListEvent): void => setPhone(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return phone;
}

interface ShellToolsDisclosureProps {
  /** Locale-aware accessible label for the toggle + popover group. */
  toggleLabel: string;
  children: React.ReactNode;
}

export const ShellToolsDisclosure: React.FC<ShellToolsDisclosureProps> = ({ toggleLabel, children }) => {
  const [open, setOpen] = useState<boolean>(false);
  const phone = useIsPhoneViewport();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);
  useEscapeClose(open, () => setOpen(false));

  useEffect(() => {
    if (!phone) setOpen(false);
  }, [phone]);

  useEffect(() => {
    if (!open || !toggleRef.current) { setAnchor(null); return; }
    const update = (): void => {
      const r = toggleRef.current!.getBoundingClientRect();
      setAnchor({ top: Math.round(r.bottom + 6), right: Math.round(window.innerWidth - r.right) });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open]);

  if (!phone) return <>{children}</>;
  return (
    <div className="shell-tools-disclosure" data-testid="shell-tools-disclosure">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        data-testid="shell-tools-toggle-btn"
        title={toggleLabel}
        onClick={() => setOpen(!open)}
      >
        {toggleLabel} {open ? '▴' : '▾'}
      </button>
      <div
        className={open ? 'shell-tools-popover' : 'studio-drawer-collapsed'}
        role="group"
        aria-label={toggleLabel}
        data-testid="shell-tools-popover"
        style={open && anchor ? { top: anchor.top, right: anchor.right } : undefined}
      >
        {children}
      </div>
    </div>
  );
};
