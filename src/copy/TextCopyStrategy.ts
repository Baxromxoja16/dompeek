import type { CopyStrategy } from './CopyStrategy';
import type { ElementInfo } from '../types';

export class TextCopyStrategy implements CopyStrategy {
  readonly id = 'text';
  readonly label = 'Text Content';
  readonly description = 'element text';

  buildText(info: ElementInfo): string {
    return info.textContent || '(no text)';
  }
}
