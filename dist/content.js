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
      return {
        tagName: el.tagName.toLowerCase(),
        id: el.id,
        classNames: Array.from(el.classList),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize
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
    return new CopyStrategyRegistry().register(new StylesCopyStrategy()).register(new ClassesCopyStrategy());
  }

  // src/DOMInspector.ts
  var DOMInspector = class {
    constructor() {
      this.currentCopyText = "";
      this.onMouseOver = (e) => {
        if (!this.settings.get().enabled || !this.isActivationKeyHeld(e)) return;
        const target = e.target;
        if (!(target instanceof HTMLElement) || this.tooltip.isOwnNode(target)) return;
        if (this.highlighter.current === target) return;
        const info = this.infoProvider.get(target);
        const { copyMode } = this.settings.get();
        this.currentCopyText = this.copyRegistry.get(copyMode).buildText(info);
        this.highlighter.clear();
        this.highlighter.apply(target);
        this.tooltip.show(info, e.clientX, e.clientY);
      };
      this.onMouseOut = (e) => {
        if (this.tooltip.isOwnNode(e.target)) return;
        const next = e.relatedTarget;
        if (next instanceof HTMLElement && !this.tooltip.isOwnNode(next)) return;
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
        if (!this.isActivationKeyHeld(e) || this.tooltip.isOwnNode(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(this.currentCopyText);
        this.tooltip.showCopyFeedback();
      };
      this.onKeyUp = (e) => {
        if (e.key === this.settings.get().activationKey) {
          this.highlighter.clear();
          this.tooltip.hide();
        }
      };
      this.settings = new SettingsManager();
      this.infoProvider = new ElementInfoProvider();
      this.highlighter = new Highlighter(this.settings);
      this.tooltip = new TooltipManager(new TooltipRenderer(), new TooltipPositioner());
      this.copyRegistry = createCopyRegistry();
    }
    async boot() {
      await this.settings.load();
      this.settings.startSync();
      this.tooltip.build();
      this.settings.onChange((s) => this.onSettingsChange(s));
      document.addEventListener("mouseover", this.onMouseOver, true);
      document.addEventListener("mouseout", this.onMouseOut, true);
      document.addEventListener("mousemove", this.onMouseMove, true);
      document.addEventListener("click", this.onMouseClick, true);
      document.addEventListener("keyup", this.onKeyUp, true);
    }
    onSettingsChange(s) {
      if (!s.enabled) {
        this.highlighter.clear();
        this.tooltip.hide();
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
