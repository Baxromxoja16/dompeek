import { OUTLINE_OFFSET } from './constants';
import type { SettingsManager } from './settings/SettingsManager';

interface HighlightState {
  element: HTMLElement;
  savedOutline: string;
  savedOutlineOffset: string;
}

export class Highlighter {
  private state: HighlightState | null = null;

  constructor(private readonly settings: SettingsManager) {}

  get current(): HTMLElement | null {
    return this.state?.element ?? null;
  }

  apply(el: HTMLElement): void {
    const { outlineColor, outlineWidth } = this.settings.get();
    this.state = {
      element: el,
      savedOutline: el.style.outline,
      savedOutlineOffset: el.style.outlineOffset,
    };
    el.style.outline = `${outlineWidth}px solid ${outlineColor}`;
    el.style.outlineOffset = OUTLINE_OFFSET;
  }

  clear(): void {
    if (!this.state) return;
    const { element, savedOutline, savedOutlineOffset } = this.state;
    element.style.outline = savedOutline;
    element.style.outlineOffset = savedOutlineOffset;
    this.state = null;
  }
}
