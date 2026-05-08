import { SettingsManager } from '../settings/SettingsManager';
import { createCopyRegistry } from '../copy/CopyStrategyRegistry';
import type { CopyMode } from '../types';

async function init(): Promise<void> {
  const mgr = new SettingsManager();
  await mgr.load();
  const s = mgr.get();

  const registry = createCopyRegistry();

  const enabledEl = document.getElementById('enabled') as HTMLInputElement;
  const colorEl = document.getElementById('outlineColor') as HTMLInputElement;
  const modesEl = document.getElementById('copyModes') as HTMLDivElement;

  enabledEl.checked = s.enabled;
  colorEl.value = s.outlineColor;

  registry.getAll().forEach((strategy) => {
    const card = document.createElement('div');
    card.className = `option${s.copyMode === strategy.id ? ' selected' : ''}`;
    card.dataset.id = strategy.id;
    card.innerHTML = `
      <div class="radio-dot"></div>
      <div>
        <div class="option-label">${strategy.label}</div>
        <div class="option-desc">${strategy.description}</div>
      </div>
    `;
    card.addEventListener('click', () => {
      modesEl.querySelectorAll('.option').forEach((el) => el.classList.remove('selected'));
      card.classList.add('selected');
      mgr.update({ copyMode: strategy.id as CopyMode });
    });
    modesEl.appendChild(card);
  });

  enabledEl.addEventListener('change', () => {
    mgr.update({ enabled: enabledEl.checked });
  });

  colorEl.addEventListener('input', () => {
    mgr.update({ outlineColor: colorEl.value });
  });
}

init().catch(console.error);
