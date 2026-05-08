import type { ElementInfo } from '../types';

export interface CopyStrategy {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  buildText(info: ElementInfo): string;
}
