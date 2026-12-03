import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

export interface CliIO {
  question(message: string): Promise<string>;
  write(message: string): void;
  close(): void;
}

export class TerminalIO implements CliIO {
  private readonly readline = createInterface({
    input: stdin,
    output: stdout,
  });

  async question(message: string): Promise<string> {
    return this.readline.question(message);
  }

  write(message: string): void {
    stdout.write(message + "\n");
  }

  close(): void {
    this.readline.close();
  }
}
