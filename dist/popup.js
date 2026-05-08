"use strict";
(() => {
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

  // src/popup/popup.ts
  async function init() {
    const mgr = new SettingsManager();
    await mgr.load();
    const s = mgr.get();
    const registry = createCopyRegistry();
    const enabledEl = document.getElementById("enabled");
    const colorEl = document.getElementById("outlineColor");
    const modesEl = document.getElementById("copyModes");
    enabledEl.checked = s.enabled;
    colorEl.value = s.outlineColor;
    registry.getAll().forEach((strategy) => {
      const card = document.createElement("div");
      card.className = `option${s.copyMode === strategy.id ? " selected" : ""}`;
      card.dataset.id = strategy.id;
      card.innerHTML = `
      <div class="radio-dot"></div>
      <div>
        <div class="option-label">${strategy.label}</div>
        <div class="option-desc">${strategy.description}</div>
      </div>
    `;
      card.addEventListener("click", () => {
        modesEl.querySelectorAll(".option").forEach((el) => el.classList.remove("selected"));
        card.classList.add("selected");
        mgr.update({ copyMode: strategy.id });
      });
      modesEl.appendChild(card);
    });
    enabledEl.addEventListener("change", () => {
      mgr.update({ enabled: enabledEl.checked });
    });
    colorEl.addEventListener("input", () => {
      mgr.update({ outlineColor: colorEl.value });
    });
  }
  init().catch(console.error);
})();
