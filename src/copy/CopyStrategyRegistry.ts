import type { CopyStrategy } from './CopyStrategy';
import { StylesCopyStrategy } from './StylesCopyStrategy';
import { ClassesCopyStrategy } from './ClassesCopyStrategy';
import { TextCopyStrategy } from './TextCopyStrategy';

export class CopyStrategyRegistry {
  private readonly map = new Map<string, CopyStrategy>();

  register(strategy: CopyStrategy): this {
    this.map.set(strategy.id, strategy);
    return this;
  }

  get(id: string): CopyStrategy {
    return this.map.get(id) ?? [...this.map.values()][0]!;
  }

  getAll(): readonly CopyStrategy[] {
    return [...this.map.values()];
  }
}

export function createCopyRegistry(): CopyStrategyRegistry {
  return new CopyStrategyRegistry()
    .register(new StylesCopyStrategy())
    .register(new ClassesCopyStrategy())
    .register(new TextCopyStrategy());
}
