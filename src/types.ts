export interface ElementInfo {
  tagName: string;
  id: string;
  classNames: string[];
  width: number;
  height: number;
  color: string;
  backgroundColor: string;
  fontFamily: string;
  fontSize: string;
  textContent: string;
}

export type CopyMode = 'styles' | 'classes' | 'text';

export interface InspectorSettings {
  outlineColor: string;
  outlineWidth: number;
  activationKey: 'Alt' | 'Control' | 'Shift';
  enabled: boolean;
  copyMode: CopyMode;
}
