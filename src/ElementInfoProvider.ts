import type { ElementInfo } from './types';

export class ElementInfoProvider {
  get(el: HTMLElement): ElementInfo {
    const rect = el.getBoundingClientRect();
    const cs = window.getComputedStyle(el);
    const text = el.textContent?.trim() || '';
    return {
      tagName: el.tagName.toLowerCase(),
      id: el.id,
      classNames: Array.from(el.classList),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      textContent: text.substring(0, 200),
    };
  }
}
