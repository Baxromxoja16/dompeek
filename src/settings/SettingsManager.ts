import type { InspectorSettings } from '../types';

const STORAGE_KEY = 'domInspectorSettings';

export const defaultSettings: InspectorSettings = {
  outlineColor: '#007bff',
  outlineWidth: 2,
  activationKey: 'Alt',
  enabled: true,
  copyMode: 'styles',
};

type ChangeHandler = (settings: InspectorSettings) => void;

interface StorageArea {
  get(key: string, callback: (result: Record<string, unknown>) => void): void;
  set(items: Record<string, unknown>, callback?: () => void): void;
}

interface StorageChange {
  newValue?: unknown;
}

interface StorageAreaWithEvents extends StorageArea {
  onChanged: {
    addListener(
      cb: (changes: Record<string, StorageChange>, area: string) => void,
    ): void;
  };
}

function getChromeStorage(): StorageArea | null {
  const g = globalThis as { chrome?: { storage?: { local?: StorageArea } } };
  return g.chrome?.storage?.local ?? null;
}

function getChromeStorageEvents(): StorageAreaWithEvents['onChanged'] | null {
  const g = globalThis as {
    chrome?: { storage?: { onChanged?: StorageAreaWithEvents['onChanged'] } };
  };
  return g.chrome?.storage?.onChanged ?? null;
}

export class SettingsManager {
  private current: InspectorSettings = { ...defaultSettings };
  private readonly listeners: ChangeHandler[] = [];

  async load(): Promise<void> {
    const saved = await this.readFromStorage();
    this.current = { ...defaultSettings, ...saved };
  }

  startSync(): void {
    const events = getChromeStorageEvents();
    if (!events) return;
    events.addListener((changes, area) => {
      if (area !== 'local' || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      if (next && typeof next === 'object') {
        this.current = { ...defaultSettings, ...(next as Partial<InspectorSettings>) };
        this.notify();
      }
    });
  }

  get(): InspectorSettings {
    return { ...this.current };
  }

  async update(partial: Partial<InspectorSettings>): Promise<void> {
    this.current = { ...this.current, ...partial };
    await this.writeToStorage(this.current);
    this.notify();
  }

  onChange(handler: ChangeHandler): void {
    this.listeners.push(handler);
  }

  private notify(): void {
    const snapshot = { ...this.current };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private readFromStorage(): Promise<Partial<InspectorSettings>> {
    const storage = getChromeStorage();
    if (storage) {
      return new Promise((resolve) => {
        storage.get(STORAGE_KEY, (result) => {
          resolve((result[STORAGE_KEY] as Partial<InspectorSettings>) ?? {});
        });
      });
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return Promise.resolve(raw ? (JSON.parse(raw) as Partial<InspectorSettings>) : {});
    } catch {
      return Promise.resolve({});
    }
  }

  private writeToStorage(settings: InspectorSettings): Promise<void> {
    const storage = getChromeStorage();
    if (storage) {
      return new Promise((resolve) => {
        storage.set({ [STORAGE_KEY]: settings }, resolve);
      });
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // storage unavailable — settings persist only in memory
    }
    return Promise.resolve();
  }
}
