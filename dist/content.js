"use strict";
(() => {
  // src/constants.ts
  var HOST_ID = "__dom-inspector-host__";
  var OUTLINE_OFFSET = "-2px";
  var TOOLTIP_OFFSET = 16;

  // src/Highlighter.ts
  var Highlighter = class {
    constructor(settings) {
      this.settings = settings;
      this.state = null;
    }
    get current() {
      return this.state?.element ?? null;
    }
    apply(el) {
      const { outlineColor, outlineWidth } = this.settings.get();
      this.state = {
        element: el,
        savedOutline: el.style.outline,
        savedOutlineOffset: el.style.outlineOffset
      };
      el.style.outline = `${outlineWidth}px solid ${outlineColor}`;
      el.style.outlineOffset = OUTLINE_OFFSET;
    }
    clear() {
      if (!this.state) return;
      const { element, savedOutline, savedOutlineOffset } = this.state;
      element.style.outline = savedOutline;
      element.style.outlineOffset = savedOutlineOffset;
      this.state = null;
    }
  };

  // src/ElementInfoProvider.ts
  var ElementInfoProvider = class {
    get(el) {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      const text = el.textContent?.trim() || "";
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
        textContent: text.substring(0, 200)
      };
    }
  };

  // src/tooltip/TooltipManager.ts
  var TOOLTIP_CSS = `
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
  var TooltipManager = class {
    constructor(renderer, positioner) {
      this.renderer = renderer;
      this.positioner = positioner;
      this.host = null;
      this.el = null;
    }
    build() {
      document.getElementById(HOST_ID)?.remove();
      this.host = document.createElement("div");
      this.host.id = HOST_ID;
      this.host.style.cssText = [
        "position:fixed",
        "top:0",
        "left:0",
        "width:0",
        "height:0",
        "z-index:9147483647",
        "pointer-events:none",
        "overflow:visible"
      ].join(";");
      const shadow = this.host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent = TOOLTIP_CSS;
      this.el = document.createElement("div");
      this.el.className = "tip";
      shadow.appendChild(style);
      shadow.appendChild(this.el);
      document.documentElement.appendChild(this.host);
    }
    show(info, x, y) {
      if (!this.el) return;
      this.el.innerHTML = this.renderer.render(info);
      this.el.classList.add("on");
      this.positioner.place(this.el, x, y);
    }
    hide() {
      this.el?.classList.remove("on");
    }
    updatePosition(x, y) {
      if (!this.el) return;
      this.positioner.place(this.el, x, y);
    }
    isVisible() {
      return this.el?.classList.contains("on") ?? false;
    }
    isOwnNode(target) {
      if (!(target instanceof HTMLElement)) return false;
      return target === this.host || !!this.host?.contains(target);
    }
    showCopyFeedback() {
      if (!this.el) return;
      const feedback = this.el.querySelector("#feedback");
      if (!feedback) return;
      feedback.style.display = "block";
      this.el.style.borderColor = "#9ece6a";
      setTimeout(() => {
        if (!this.el) return;
        feedback.style.display = "none";
        this.el.style.borderColor = "#3b4261";
      }, 1500);
    }
  };

  // src/utils/color.ts
  function toHex(rgb) {
    if (rgb === "transparent") return "transparent";
    const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return rgb;
    return "#" + [m[1], m[2], m[3]].map((n) => parseInt(n, 10).toString(16).padStart(2, "0")).join("").toUpperCase();
  }

  // src/tooltip/TooltipRenderer.ts
  var TooltipRenderer = class {
    render(info) {
      const id = info.id ? `#${info.id}` : null;
      const cls = info.classNames.length ? info.classNames.map((c) => `.${c}`).join(" ") : null;
      const font = info.fontFamily.split(",")[0].trim().replace(/['"]/g, "");
      return `
      <div id="feedback" style="display:none; color: #9ece6a; font-weight: bold; margin-bottom: 8px; border-bottom: 1px solid #3b4261; padding-bottom: 4px;">
        \u2705 Copied to clipboard!
      </div>
      <div class="tag">&lt;${info.tagName}&gt;</div>
      ${this.row("ID", id ?? "\u2014", !id)}
      ${this.row("Class", cls ?? "\u2014", !cls)}
      ${this.row("Size", `${info.width} &times; ${info.height} px`)}
      ${this.colorRow("Color", info.color)}
      ${this.colorRow("Background", info.backgroundColor)}
      ${this.row("Font Family", font)}
      ${this.row("Font Size", info.fontSize)}
    `;
    }
    row(label, value, dim = false) {
      return `<div class="row">
      <span class="lbl">${label}</span>
      <span class="val${dim ? " dim" : ""}">${value}</span>
    </div>`;
    }
    colorRow(label, cssColor) {
      const hex = toHex(cssColor);
      const isTransparent = cssColor === "transparent" || cssColor === "rgba(0, 0, 0, 0)";
      const swatch = isTransparent ? `<span class="swatch" style="background:transparent;border-style:dashed"></span>` : `<span class="swatch" style="background:${cssColor}"></span>`;
      return `<div class="row">
      <span class="lbl">${label}</span>
      <span class="val color-val">${swatch}${hex}</span>
    </div>`;
    }
  };

  // src/tooltip/TooltipPositioner.ts
  var TooltipPositioner = class {
    place(el, x, y) {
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
  };

  // src/context-menu/ContextMenuManager.ts
  var CONTEXT_MENU_HOST_ID = "__dom-inspector-context-menu-host__";
  var CONTEXT_MENU_CSS = `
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
  var ContextMenuManager = class {
    constructor() {
      this.host = null;
      this.el = null;
      this.callbacks = /* @__PURE__ */ new Map();
    }
    build() {
      document.getElementById(CONTEXT_MENU_HOST_ID)?.remove();
      this.host = document.createElement("div");
      this.host.id = CONTEXT_MENU_HOST_ID;
      this.host.style.cssText = [
        "position:fixed",
        "top:0",
        "left:0",
        "width:0",
        "height:0",
        "z-index:2147483646",
        "pointer-events:none",
        "overflow:visible"
      ].join(";");
      const shadow = this.host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent = CONTEXT_MENU_CSS;
      this.el = document.createElement("div");
      this.el.className = "menu";
      shadow.appendChild(style);
      shadow.appendChild(this.el);
      document.documentElement.appendChild(this.host);
    }
    show(strategies, x, y, onSelect) {
      if (!this.el) return;
      this.el.innerHTML = strategies.map((s) => {
        const id = `item-${s.id}`;
        this.callbacks.set(id, () => onSelect(s.id));
        return `
          <div class="menu-item" data-id="${id}">
            <div class="menu-item-label">${s.label}</div>
            <div class="menu-item-desc">${s.description}</div>
          </div>
        `;
      }).join("");
      this.el.classList.add("on");
      const items = this.el.querySelectorAll(".menu-item");
      items.forEach((item) => {
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = item.getAttribute("data-id");
          if (id && this.callbacks.has(id)) {
            this.callbacks.get(id)?.();
          }
          this.hide();
        });
      });
      this.positionMenu(x, y);
    }
    positionMenu(x, y) {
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
    hide() {
      this.el?.classList.remove("on");
      this.callbacks.clear();
    }
    isOwnNode(target) {
      if (!(target instanceof HTMLElement)) return false;
      return target === this.host || !!this.host?.contains(target);
    }
  };

  // src/settings/SettingsManager.ts
  var STORAGE_KEY = "domInspectorSettings";
  var defaultSettings = {
    outlineColor: "#007bff",
    outlineWidth: 2,
    activationKey: "Alt",
    enabled: true,
    copyMode: "styles"
  };
  function getChromeStorage() {
    const g = globalThis;
    return g.chrome?.storage?.local ?? null;
  }
  function getChromeStorageEvents() {
    const g = globalThis;
    return g.chrome?.storage?.onChanged ?? null;
  }
  var SettingsManager = class {
    constructor() {
      this.current = { ...defaultSettings };
      this.listeners = [];
    }
    async load() {
      const saved = await this.readFromStorage();
      this.current = { ...defaultSettings, ...saved };
    }
    startSync() {
      const events = getChromeStorageEvents();
      if (!events) return;
      events.addListener((changes, area) => {
        if (area !== "local" || !changes[STORAGE_KEY]) return;
        const next = changes[STORAGE_KEY].newValue;
        if (next && typeof next === "object") {
          this.current = { ...defaultSettings, ...next };
          this.notify();
        }
      });
    }
    get() {
      return { ...this.current };
    }
    async update(partial) {
      this.current = { ...this.current, ...partial };
      await this.writeToStorage(this.current);
      this.notify();
    }
    onChange(handler) {
      this.listeners.push(handler);
    }
    notify() {
      const snapshot = { ...this.current };
      this.listeners.forEach((fn) => fn(snapshot));
    }
    readFromStorage() {
      const storage = getChromeStorage();
      if (storage) {
        return new Promise((resolve) => {
          storage.get(STORAGE_KEY, (result) => {
            resolve(result[STORAGE_KEY] ?? {});
          });
        });
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return Promise.resolve(raw ? JSON.parse(raw) : {});
      } catch {
        return Promise.resolve({});
      }
    }
    writeToStorage(settings) {
      const storage = getChromeStorage();
      if (storage) {
        return new Promise((resolve) => {
          storage.set({ [STORAGE_KEY]: settings }, resolve);
        });
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch {
      }
      return Promise.resolve();
    }
  };

  // src/copy/StylesCopyStrategy.ts
  var StylesCopyStrategy = class {
    constructor() {
      this.id = "styles";
      this.label = "CSS Styles";
      this.description = "color, font, size properties";
    }
    buildText(info) {
      return [
        `color: ${info.color};`,
        `background-color: ${info.backgroundColor};`,
        `font-family: ${info.fontFamily};`,
        `font-size: ${info.fontSize};`,
        `width: ${info.width}px;`,
        `height: ${info.height}px;`
      ].join("\n");
    }
  };

  // src/copy/ClassesCopyStrategy.ts
  var ClassesCopyStrategy = class {
    constructor() {
      this.id = "classes";
      this.label = "Class Names";
      this.description = ".class-a .class-b ...";
    }
    buildText(info) {
      if (info.classNames.length === 0) return info.tagName;
      return info.classNames.map((c) => `.${c}`).join(" ");
    }
  };

  // src/copy/TextCopyStrategy.ts
  var TextCopyStrategy = class {
    constructor() {
      this.id = "text";
      this.label = "Text Content";
      this.description = "element text";
    }
    buildText(info) {
      return info.textContent || "(no text)";
    }
  };

  // src/copy/CopyStrategyRegistry.ts
  var CopyStrategyRegistry = class {
    constructor() {
      this.map = /* @__PURE__ */ new Map();
    }
    register(strategy) {
      this.map.set(strategy.id, strategy);
      return this;
    }
    get(id) {
      return this.map.get(id) ?? [...this.map.values()][0];
    }
    getAll() {
      return [...this.map.values()];
    }
  };
  function createCopyRegistry() {
    return new CopyStrategyRegistry().register(new StylesCopyStrategy()).register(new ClassesCopyStrategy()).register(new TextCopyStrategy());
  }

  // src/DOMInspector.ts
  var DOMInspector = class {
    constructor() {
      this.currentCopyText = "";
      this.onMouseOver = (e) => {
        console.log("Mouse over:", e.target);
        if (!this.settings.get().enabled || !this.isActivationKeyHeld(e)) return;
        const target = e.target;
        if (!(target instanceof HTMLElement) || this.tooltip.isOwnNode(target) || this.contextMenu.isOwnNode(target)) return;
        if (this.highlighter.current === target) return;
        const info = this.infoProvider.get(target);
        const { copyMode } = this.settings.get();
        this.currentCopyText = this.copyRegistry.get(copyMode).buildText(info);
        this.highlighter.clear();
        this.highlighter.apply(target);
        this.tooltip.show(info, e.clientX, e.clientY);
      };
      this.onMouseOut = (e) => {
        if (this.tooltip.isOwnNode(e.target) || this.contextMenu.isOwnNode(e.target)) return;
        const next = e.relatedTarget;
        if (next instanceof HTMLElement && !this.tooltip.isOwnNode(next) && !this.contextMenu.isOwnNode(next)) return;
        this.highlighter.clear();
        this.tooltip.hide();
      };
      this.onMouseMove = (e) => {
        if (!this.isActivationKeyHeld(e)) {
          if (this.tooltip.isVisible()) {
            this.highlighter.clear();
            this.tooltip.hide();
          }
          return;
        }
        if (this.tooltip.isVisible()) {
          this.tooltip.updatePosition(e.clientX, e.clientY);
        }
      };
      this.onMouseClick = (e) => {
        if (!this.isActivationKeyHeld(e) || this.tooltip.isOwnNode(e.target) || this.contextMenu.isOwnNode(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(this.currentCopyText);
        this.tooltip.showCopyFeedback();
      };
      this.onContextMenu = (e) => {
        if (!this.settings.get().enabled || !this.isActivationKeyHeld(e)) return;
        if (this.contextMenu.isOwnNode(e.target)) return;
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;
        e.preventDefault();
        e.stopPropagation();
        const strategies = this.copyRegistry.getAll();
        this.contextMenu.show(strategies, e.clientX, e.clientY, (strategyId) => {
          const strategy = this.copyRegistry.get(strategyId);
          const info = this.infoProvider.get(target);
          const text = strategy.buildText(info);
          console.log(`Copying with strategy "${strategy.label}":`, text);
          console.log("Element info:", info);
          navigator.clipboard.writeText(text);
          this.tooltip.showCopyFeedback();
        });
      };
      this.onDocumentClick = (e) => {
        if (!this.contextMenu.isOwnNode(e.target)) {
          this.contextMenu.hide();
        }
      };
      this.onKeyUp = (e) => {
        if (e.key === this.settings.get().activationKey) {
          this.highlighter.clear();
          this.tooltip.hide();
          this.contextMenu.hide();
        }
      };
      this.settings = new SettingsManager();
      this.infoProvider = new ElementInfoProvider();
      this.highlighter = new Highlighter(this.settings);
      this.tooltip = new TooltipManager(new TooltipRenderer(), new TooltipPositioner());
      this.contextMenu = new ContextMenuManager();
      this.copyRegistry = createCopyRegistry();
    }
    async boot() {
      await this.settings.load();
      this.settings.startSync();
      this.tooltip.build();
      this.contextMenu.build();
      this.settings.onChange((s) => this.onSettingsChange(s));
      console.log("DOM Inspector initialized with settings:", this.settings.get());
      document.addEventListener("mouseover", this.onMouseOver, true);
      document.addEventListener("mouseout", this.onMouseOut, true);
      document.addEventListener("mousemove", this.onMouseMove, true);
      document.addEventListener("click", this.onMouseClick, true);
      document.addEventListener("contextmenu", this.onContextMenu, true);
      document.addEventListener("keyup", this.onKeyUp, true);
      document.addEventListener("click", this.onDocumentClick, true);
    }
    onSettingsChange(s) {
      if (!s.enabled) {
        this.highlighter.clear();
        this.tooltip.hide();
        this.contextMenu.hide();
        return;
      }
      const highlighted = this.highlighter.current;
      if (highlighted) {
        this.highlighter.clear();
        this.highlighter.apply(highlighted);
      }
    }
    isActivationKeyHeld(e) {
      switch (this.settings.get().activationKey) {
        case "Control":
          return e.ctrlKey;
        case "Shift":
          return e.shiftKey;
        case "Alt":
        default:
          return e.altKey;
      }
    }
  };

  // src/content.ts
  new DOMInspector().boot().catch(console.error);
})();
