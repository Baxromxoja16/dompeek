import { TOOLTIP_OFFSET } from '../constants';

export class TooltipPositioner {
  place(el: HTMLDivElement, x: number, y: number): void {
    const vpW = window.innerWidth;
    const vpH = window.innerHeight;
    const rect = el.getBoundingClientRect();
    const tipW = rect.width || 360;
    const tipH = rect.height || 220;

    let left = x + TOOLTIP_OFFSET;
    let top = y + TOOLTIP_OFFSET;

    if (left + tipW > vpW - 8) left = x - tipW - TOOLTIP_OFFSET;
    if (top + tipH > vpH - 8) top = y - tipH - TOOLTIP_OFFSET;

    el.style.left = `${Math.max(8, left)}px`;
    el.style.top = `${Math.max(8, top)}px`;
  }
}
