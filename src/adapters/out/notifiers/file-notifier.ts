import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

import type { Notifier, Notification } from "../../../core/ports/out/notifier.js";

export class FileNotifier implements Notifier {
  constructor(private readonly filePath: string) {}

  async notify(notification: Notification): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });

    const entry = [
      `[${new Date().toISOString()}]`,
      `Destinatario: ${notification.recipientName}`,
      `Correo: ${notification.recipientEmail}`,
      `Mensaje: ${notification.message}`,
      "",
    ].join("\n");

    await appendFile(this.filePath, entry + "\n", "utf8");
  }
}
