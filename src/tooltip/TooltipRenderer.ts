import type { ElementInfo } from '../types';
import { toHex } from '../utils/color';

export class TooltipRenderer {
  render(info: ElementInfo): string {
    const id = info.id ? `#${info.id}` : null;
    const cls = info.classNames.length
      ? info.classNames.map((c) => `.${c}`).join(' ')
      : null;
    const font = info.fontFamily.split(',')[0].trim().replace(/['"]/g, '');

    return `
      <div id="feedback" style="display:none; color: #9ece6a; font-weight: bold; margin-bottom: 8px; border-bottom: 1px solid #3b4261; padding-bottom: 4px;">
        ✅ Copied to clipboard!
      </div>
      <div class="tag">&lt;${info.tagName}&gt;</div>
      ${this.row('ID', id ?? '—', !id)}
      ${this.row('Class', cls ?? '—', !cls)}
      ${this.row('Size', `${info.width} &times; ${info.height} px`)}
      ${this.colorRow('Color', info.color)}
      ${this.colorRow('Background', info.backgroundColor)}
      ${this.row('Font Family', font)}
      ${this.row('Font Size', info.fontSize)}
    `;
  }

  private row(label: string, value: string, dim = false): string {
    return `<div class="row">
      <span class="lbl">${label}</span>
      <span class="val${dim ? ' dim' : ''}">${value}</span>
    </div>`;
  }

  private colorRow(label: string, cssColor: string): string {
    const hex = toHex(cssColor);
    const isTransparent =
      cssColor === 'transparent' || cssColor === 'rgba(0, 0, 0, 0)';
    const swatch = isTransparent
      ? `<span class="swatch" style="background:transparent;border-style:dashed"></span>`
      : `<span class="swatch" style="background:${cssColor}"></span>`;
    return `<div class="row">
      <span class="lbl">${label}</span>
      <span class="val color-val">${swatch}${hex}</span>
    </div>`;
  }
}
