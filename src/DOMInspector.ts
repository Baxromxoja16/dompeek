import { Highlighter } from './Highlighter';
import { ElementInfoProvider } from './ElementInfoProvider';
import { TooltipManager } from './tooltip/TooltipManager';
import { TooltipRenderer } from './tooltip/TooltipRenderer';
import { TooltipPositioner } from './tooltip/TooltipPositioner';
import { ContextMenuManager } from './context-menu/ContextMenuManager';
import { SettingsManager } from './settings/SettingsManager';
import { CopyStrategyRegistry, createCopyRegistry } from './copy/CopyStrategyRegistry';
import type { InspectorSettings } from './types';

export class DOMInspector {
  private readonly settings: SettingsManager;
  private readonly highlighter: Highlighter;
  private readonly tooltip: TooltipManager;
  private readonly contextMenu: ContextMenuManager;
  private readonly infoProvider: ElementInfoProvider;
  private readonly copyRegistry: CopyStrategyRegistry;
  private currentCopyText = '';

  constructor() {
    this.settings = new SettingsManager();
    this.infoProvider = new ElementInfoProvider();
    this.highlighter = new Highlighter(this.settings);
    this.tooltip = new TooltipManager(new TooltipRenderer(), new TooltipPositioner());
    this.contextMenu = new ContextMenuManager();
    this.copyRegistry = createCopyRegistry();
  }

  async boot(): Promise<void> {
    await this.settings.load();
    this.settings.startSync();
    this.tooltip.build();
    this.contextMenu.build();

    this.settings.onChange((s) => this.onSettingsChange(s));
    console.log('DOM Inspector initialized with settings:', this.settings.get());
    document.addEventListener('mouseover', this.onMouseOver, true);
    document.addEventListener('mouseout', this.onMouseOut, true);
    document.addEventListener('mousemove', this.onMouseMove, true);
    document.addEventListener('click', this.onMouseClick, true);
    document.addEventListener('contextmenu', this.onContextMenu, true);
    document.addEventListener('keyup', this.onKeyUp, true);
    document.addEventListener('click', this.onDocumentClick, true);
  }

  private onSettingsChange(s: InspectorSettings): void {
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
    if (!(target instanceof HTMLElement) || this.tooltip.isOwnNode(target) || this.contextMenu.isOwnNode(target)) return;
    if (this.highlighter.current === target) return;

    const info = this.infoProvider.get(target);
    const { copyMode } = this.settings.get();
    this.currentCopyText = this.copyRegistry.get(copyMode).buildText(info);

    this.highlighter.clear();
    this.highlighter.apply(target);
    this.tooltip.show(info, e.clientX, e.clientY);
  };

  private readonly onMouseOut = (e: MouseEvent): void => {
    if (this.tooltip.isOwnNode(e.target) || this.contextMenu.isOwnNode(e.target)) return;
    const next = e.relatedTarget as HTMLElement | null;
    if (next instanceof HTMLElement && !this.tooltip.isOwnNode(next) && !this.contextMenu.isOwnNode(next)) return;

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
    if (!this.isActivationKeyHeld(e) || this.tooltip.isOwnNode(e.target) || this.contextMenu.isOwnNode(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(this.currentCopyText);
    this.tooltip.showCopyFeedback();
  };

  private readonly onContextMenu = (e: MouseEvent): void => {
    if (!this.settings.get().enabled || !this.isActivationKeyHeld(e)) return;
    if (this.contextMenu.isOwnNode(e.target)) return;

    const target = e.target as HTMLElement;
    if (!(target instanceof HTMLElement)) return;

    e.preventDefault();
    e.stopPropagation();

    const strategies = this.copyRegistry.getAll();
    this.contextMenu.show(strategies, e.clientX, e.clientY, (strategyId) => {
      const strategy = this.copyRegistry.get(strategyId);
      const info = this.infoProvider.get(target);
      const text = strategy.buildText(info);
      console.log(`Copying with strategy "${strategy.label}":`, text);
      console.log('Element info:', info);
      navigator.clipboard.writeText(text);
      this.tooltip.showCopyFeedback();
    });
  };

  private readonly onDocumentClick = (e: MouseEvent): void => {
    if (!this.contextMenu.isOwnNode(e.target)) {
      this.contextMenu.hide();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === this.settings.get().activationKey) {
      this.highlighter.clear();
      this.tooltip.hide();
      this.contextMenu.hide();
    }
  };
}
