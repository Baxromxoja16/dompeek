import { Highlighter } from './Highlighter';
import { ElementInfoProvider } from './ElementInfoProvider';
import { TooltipManager } from './tooltip/TooltipManager';
import { TooltipRenderer } from './tooltip/TooltipRenderer';
import { TooltipPositioner } from './tooltip/TooltipPositioner';
import { SettingsManager } from './settings/SettingsManager';
import { CopyStrategyRegistry, createCopyRegistry } from './copy/CopyStrategyRegistry';
import type { InspectorSettings } from './types';

export class DOMInspector {
  private readonly settings: SettingsManager;
  private readonly highlighter: Highlighter;
  private readonly tooltip: TooltipManager;
  private readonly infoProvider: ElementInfoProvider;
  private readonly copyRegistry: CopyStrategyRegistry;
  private currentCopyText = '';

  constructor() {
    this.settings = new SettingsManager();
    this.infoProvider = new ElementInfoProvider();
    this.highlighter = new Highlighter(this.settings);
    this.tooltip = new TooltipManager(new TooltipRenderer(), new TooltipPositioner());
    this.copyRegistry = createCopyRegistry();
  }

  async boot(): Promise<void> {
    await this.settings.load();
    this.settings.startSync();
    this.tooltip.build();

    this.settings.onChange((s) => this.onSettingsChange(s));

    document.addEventListener('mouseover', this.onMouseOver, true);
    document.addEventListener('mouseout', this.onMouseOut, true);
    document.addEventListener('mousemove', this.onMouseMove, true);
    document.addEventListener('click', this.onMouseClick, true);
    document.addEventListener('keyup', this.onKeyUp, true);
  }

  private onSettingsChange(s: InspectorSettings): void {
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

  private isActivationKeyHeld(e: MouseEvent | KeyboardEvent): boolean {
    switch (this.settings.get().activationKey) {
      case 'Control': return e.ctrlKey;
      case 'Shift': return e.shiftKey;
      case 'Alt':
      default: return e.altKey;
    }
  }

  private readonly onMouseOver = (e: MouseEvent): void => {
    if (!this.settings.get().enabled || !this.isActivationKeyHeld(e)) return;
    const target = e.target as HTMLElement;
    if (!(target instanceof HTMLElement) || this.tooltip.isOwnNode(target)) return;
    if (this.highlighter.current === target) return;

    const info = this.infoProvider.get(target);
    const { copyMode } = this.settings.get();
    this.currentCopyText = this.copyRegistry.get(copyMode).buildText(info);

    this.highlighter.clear();
    this.highlighter.apply(target);
    this.tooltip.show(info, e.clientX, e.clientY);
  };

  private readonly onMouseOut = (e: MouseEvent): void => {
    if (this.tooltip.isOwnNode(e.target)) return;
    const next = e.relatedTarget as HTMLElement | null;
    if (next instanceof HTMLElement && !this.tooltip.isOwnNode(next)) return;

    this.highlighter.clear();
    this.tooltip.hide();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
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

  private readonly onMouseClick = (e: MouseEvent): void => {
    if (!this.isActivationKeyHeld(e) || this.tooltip.isOwnNode(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(this.currentCopyText);
    this.tooltip.showCopyFeedback();
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === this.settings.get().activationKey) {
      this.highlighter.clear();
      this.tooltip.hide();
    }
  };
}
