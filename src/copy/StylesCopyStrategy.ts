import type { CopyStrategy } from './CopyStrategy';
import type { ElementInfo } from '../types';

export class StylesCopyStrategy implements CopyStrategy {
  readonly id = 'styles';
  readonly label = 'CSS Styles';
  readonly description = 'color, font, size properties';

  buildText(info: ElementInfo): string {
    return [
      `color: ${info.color};`,
      `background-color: ${info.backgroundColor};`,
      `font-family: ${info.fontFamily};`,
      `font-size: ${info.fontSize};`,
      `width: ${info.width}px;`,
      `height: ${info.height}px;`,
    ].join('\n');
  }
}
