import { useEffect, useRef, useState } from 'react';

export function useFocusMode(triggerSelector = '[data-focus-toggle]') {
  const [focused, setFocused] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focused || !workspace.current) return;
    const container = workspace.current;
    const previousFocus = document.activeElement;
    const trigger = container.querySelector<HTMLButtonElement>(triggerSelector);
    const previousOverflow = document.body.style.overflow;
    const siblings: { element: HTMLElement; inert: boolean }[] = [];
    for (let element: HTMLElement | null = container; element?.parentElement; element = element.parentElement) {
      for (const sibling of element.parentElement.children) {
        if (sibling !== element && sibling instanceof HTMLElement) {
          siblings.push({ element: sibling, inert: sibling.inert });
          sibling.inert = true;
        }
      }
    }
    document.body.style.overflow = 'hidden';
    trigger?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setFocused(false); }
      if (event.key !== 'Tab') return;
      const focusable = [...container.querySelectorAll<HTMLElement>('button, select, input, a[href], [tabindex]')]
        .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0);
      const first = focusable[0], last = focusable.at(-1);
      if (!container.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keyboard, true);
    return () => {
      document.removeEventListener('keydown', keyboard, true);
      document.body.style.overflow = previousOverflow;
      siblings.forEach(({ element, inert }) => { element.inert = inert; });
      const restore = trigger?.isConnected ? trigger : previousFocus;
      if (restore instanceof HTMLElement && restore.isConnected) restore.focus({ preventScroll: true });
    };
  }, [focused, triggerSelector]);
  return { focused, setFocused, workspace };
}
