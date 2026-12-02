import { useEffect } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const isModal = (el: Element) =>
  el.getAttribute("role") === "dialog" &&
  (el.getAttribute("aria-modal") === "true" || el.classList.contains("finance-lightbox"));

/** The topmost open modal dialog, if any. */
function topModal(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(isModal);
  return all.length ? all[all.length - 1] : null;
}

/**
 * One place that gives every modal dialog the keyboard behaviour it needs, so each dialog
 * does not have to repeat it: focus moves into the dialog when it opens, Tab stays inside it,
 * Escape closes it, and focus goes back to what opened it.
 */
export function ModalA11y() {
  useEffect(() => {
    let current: HTMLElement | null = null;
    let opener: HTMLElement | null = null;

    const sync = () => {
      const modal = topModal();
      if (modal === current) return;
      if (!modal && current) {
        // closed: hand focus back to what opened it
        const back = opener;
        current = null;
        opener = null;
        if (back && document.contains(back)) back.focus({ preventScroll: true });
        return;
      }
      if (modal) {
        if (!current) opener = document.activeElement as HTMLElement | null;
        current = modal;
        if (!modal.contains(document.activeElement)) {
          if (!modal.hasAttribute("tabindex")) modal.setAttribute("tabindex", "-1");
          // prefer the heading so a screen reader starts at the title, not a field
          const target = modal.querySelector<HTMLElement>("h1,h2,h3") ?? modal;
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      }
    };

    const onKey = (e: KeyboardEvent) => {
      const modal = topModal();
      if (!modal) return;
      if (e.key === "Escape") {
        const close =
          modal.querySelector<HTMLElement>('.modal-close,button[aria-label^="Close"]') ??
          modal.querySelector<HTMLElement>('button[aria-label*="lose"]');
        if (close) {
          e.preventDefault();
          e.stopPropagation();
          close.click();
        } else if (modal.classList.contains("finance-lightbox")) {
          e.preventDefault();
          modal.click();
        }
        return;
      }
      if (e.key === "Tab") {
        const items = Array.from(modal.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          el => el.offsetParent !== null || el === document.activeElement
        );
        if (!items.length) {
          e.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!active || !modal.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && (active === first || active === modal || active.tabIndex === -1)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("keydown", onKey, true);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return null;
}
