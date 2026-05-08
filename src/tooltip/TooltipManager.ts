import { HOST_ID } from '../constants';
import type { ElementInfo } from '../types';
import { TooltipRenderer } from './TooltipRenderer';
import { TooltipPositioner } from './TooltipPositioner';

const TOOLTIP_CSS = `
  .tip {
    position: fixed;
    display: none;
    background: #1a1b26;
    color: #c0caf5;
    border: 1px solid #3b4261;
    border-radius: 8px;
    padding: 12px 14px;
    font-family: 'Consolas', 'Menlo', 'Monaco', monospace;
    font-size: 12px;
    line-height: 1.75;
    max-width: 360px;
    min-width: 230px;
    box-shadow: 0 12px 32px rgba(0,0,0,0.55);
    pointer-events: none;
    box-sizing: border-box;
    white-space: nowrap;
  }
  .tip.on { display: block; }
  .tag {
    color: #f7768e;
    font-size: 13px;
    font-weight: bold;
    margin-bottom: 7px;
    padding-bottom: 6px;
    border-bottom: 1px solid #3b4261;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .lbl {
    color: #7aa2f7;
    min-width: 116px;
    font-size: 11px;
    flex-shrink: 0;
  }
  .val {
    color: #9ece6a;
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 200px;
  }
  .val.dim { color: #565f89; }
  .swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    border: 1px solid rgba(255,255,255,0.2);
    margin-right: 5px;
    flex-shrink: 0;
    vertical-align: middle;
  }
  .color-val {
    display: flex;
    align-items: center;
  }
`;

export class TooltipManager {
  private host: HTMLDivElement | null = null;
  private el: HTMLDivElement | null = null;

  constructor(
    private readonly renderer: TooltipRenderer,
    private readonly positioner: TooltipPositioner,
  ) {}

  build(): void {
    document.getElementById(HOST_ID)?.remove();

    this.host = document.createElement('div');
    this.host.id = HOST_ID;
    this.host.style.cssText = [
      'position:fixed',
      'top:0',
      'left:0',
      'width:0',
      'height:0',
      'z-index:9147483647',
      'pointer-events:none',
      'overflow:visible',
    ].join(';');

    const shadow = this.host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = TOOLTIP_CSS;

    this.el = document.createElement('div');
    this.el.className = 'tip';

    shadow.appendChild(style);
    shadow.appendChild(this.el);
    document.documentElement.appendChild(this.host);
  }

  show(info: ElementInfo, x: number, y: number): void {
    if (!this.el) return;
    this.el.innerHTML = this.renderer.render(info);
    this.el.classList.add('on');
    this.positioner.place(this.el, x, y);
  }

  hide(): void {
    this.el?.classList.remove('on');
  }

  updatePosition(x: number, y: number): void {
    if (!this.el) return;
    this.positioner.place(this.el, x, y);
  }

  isVisible(): boolean {
    return this.el?.classList.contains('on') ?? false;
  }

  isOwnNode(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return target === this.host || !!this.host?.contains(target);
  }

  showCopyFeedback(): void {
    if (!this.el) return;
    const feedback = this.el.querySelector<HTMLElement>('#feedback');
    if (!feedback) return;

    feedback.style.display = 'block';
    this.el.style.borderColor = '#9ece6a';

    setTimeout(() => {
      if (!this.el) return;
      feedback.style.display = 'none';
      this.el.style.borderColor = '#3b4261';
    }, 1500);
  }
}
