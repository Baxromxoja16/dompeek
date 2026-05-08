import type { CopyStrategy } from '../copy/CopyStrategy';

const CONTEXT_MENU_HOST_ID = '__dom-inspector-context-menu-host__';

const CONTEXT_MENU_CSS = `
  .menu {
    position: fixed;
    display: none;
    background: #1a1b26;
    border: 1px solid #3b4261;
    border-radius: 6px;
    padding: 4px 0;
    box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    min-width: 160px;
    z-index: 10000;
    box-sizing: border-box;
  }
  .menu.on { display: block; }

  .menu-item {
    display: flex;
    flex-direction: column;
    padding: 8px 12px;
    cursor: pointer;
    user-select: none;
    transition: background-color 0.15s;
  }
  .menu-item:hover {
    background-color: #2d2e3b;
  }

  .menu-item-label {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 12px;
    color: #c0caf5;
    font-weight: 500;
  }

  .menu-item-desc {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 10px;
    color: #7f8da8;
    margin-top: 2px;
  }
`;

export class ContextMenuManager {
  private host: HTMLDivElement | null = null;
  private el: HTMLDivElement | null = null;
  private callbacks = new Map<string, () => void>();

  build(): void {
    document.getElementById(CONTEXT_MENU_HOST_ID)?.remove();

    this.host = document.createElement('div');
    this.host.id = CONTEXT_MENU_HOST_ID;
    this.host.style.cssText = [
      'position:fixed',
      'top:0',
      'left:0',
      'width:0',
      'height:0',
      'z-index:2147483646',
      'pointer-events:none',
      'overflow:visible',
    ].join(';');

    const shadow = this.host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = CONTEXT_MENU_CSS;

    this.el = document.createElement('div');
    this.el.className = 'menu';

    shadow.appendChild(style);
    shadow.appendChild(this.el);
    document.documentElement.appendChild(this.host);
  }

  show(strategies: readonly CopyStrategy[], x: number, y: number, onSelect: (id: string) => void): void {
    if (!this.el) return;

    this.el.innerHTML = strategies
      .map((s) => {
        const id = `item-${s.id}`;
        this.callbacks.set(id, () => onSelect(s.id));
        return `
          <div class="menu-item" data-id="${id}">
            <div class="menu-item-label">${s.label}</div>
            <div class="menu-item-desc">${s.description}</div>
          </div>
        `;
      })
      .join('');

    this.el.classList.add('on');

    // Add click handlers to menu items
    const items = this.el.querySelectorAll<HTMLElement>('.menu-item');
    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = item.getAttribute('data-id');
        if (id && this.callbacks.has(id)) {
          this.callbacks.get(id)?.();
        }
        this.hide();
      });
    });

    this.positionMenu(x, y);
  }

  private positionMenu(x: number, y: number): void {
    if (!this.el) return;

    const rect = this.el.getBoundingClientRect();
    const vpW = window.innerWidth;
    const vpH = window.innerHeight;

    let left = x;
    let top = y;

    if (left + rect.width > vpW - 8) {
      left = x - rect.width;
    }
    if (top + rect.height > vpH - 8) {
      top = y - rect.height;
    }

    this.el.style.left = `${Math.max(8, left)}px`;
    this.el.style.top = `${Math.max(8, top)}px`;
  }

  hide(): void {
    this.el?.classList.remove('on');
    this.callbacks.clear();
  }

  isOwnNode(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return target === this.host || !!this.host?.contains(target);
  }
}
