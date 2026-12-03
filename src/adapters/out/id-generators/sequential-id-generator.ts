import type { IdGenerator } from "../../../core/ports/out/id-generator.js";

export class SequentialIdGenerator implements IdGenerator {
  private sequence = 0;

  constructor(private readonly prefix = "test") {}

  generate(): string {
    this.sequence += 1;

    return `${this.prefix}-${this.sequence}`;
  }
}