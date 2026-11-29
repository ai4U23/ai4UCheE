// Close-on-Escape for shell popovers (R8 a11y ticket — none of the shell popovers
// handled Escape). While `open`, a window keydown Escape fires `onClose` once; the
// listener is attached only while open so idle popovers cost nothing.
import { useEffect } from 'react';

export function useEscapeClose(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}
