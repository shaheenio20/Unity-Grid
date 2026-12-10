import { useEffect, useRef } from "react";

export function useDialogFocus(open, selector, onClose, locked = false) {
  const state = useRef({ onClose, locked });
  useEffect(() => { state.current = { onClose, locked }; }, [onClose, locked]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const dialog = document.querySelector(selector);
    if (!dialog) return;
    const controls = () => [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length && !element.closest("[hidden]"));
    const focusTarget = dialog.querySelector('[data-dialog-focus], [autofocus]') || dialog.querySelector('input:not([type="file"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)') || controls()[0];
    focusTarget?.focus();
    const handleKey = event => {
      if (event.target instanceof Element && event.target.closest(".swal2-container")) return;
      if (event.key === "Escape" && !state.current.locked) { event.preventDefault(); state.current.onClose(); return; }
      if (event.key !== "Tab") return;
      const items = controls();
      if (!items.length) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === items[0] || !dialog.contains(document.activeElement))) { event.preventDefault(); items[items.length - 1].focus(); }
      else if (!event.shiftKey && (document.activeElement === items[items.length - 1] || !dialog.contains(document.activeElement))) { event.preventDefault(); items[0].focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); if (previous?.isConnected) previous.focus?.(); };
  }, [open, selector]);
}
