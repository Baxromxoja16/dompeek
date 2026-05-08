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
}

export type CopyMode = 'styles' | 'classes';

export interface InspectorSettings {
  outlineColor: string;
  outlineWidth: number;
  activationKey: 'Alt' | 'Control' | 'Shift';
  enabled: boolean;
  copyMode: CopyMode;
}
