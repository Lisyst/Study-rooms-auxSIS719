import { randomUUID } from "node:crypto";

import type { IdGenerator } from "../../../core/ports/out/id-generator.js";

export class UuidGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
