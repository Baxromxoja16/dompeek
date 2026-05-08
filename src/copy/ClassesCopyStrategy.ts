import type { CopyStrategy } from './CopyStrategy';
import type { ElementInfo } from '../types';

export class ClassesCopyStrategy implements CopyStrategy {
  readonly id = 'classes';
  readonly label = 'Class Names';
  readonly description = '.class-a .class-b ...';

  buildText(info: ElementInfo): string {
    if (info.classNames.length === 0) return info.tagName;
    return info.classNames.map((c) => `.${c}`).join(' ');
  }
}
