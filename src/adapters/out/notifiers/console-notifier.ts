import type { Notifier, Notification } from "../../../core/ports/out/notifier.js";

export class ConsoleNotifier implements Notifier {
  async notify(notification: Notification): Promise<void> {
    console.log("\n--- NOTIFICACIÓN ---");
    console.log(`Destinatario: ${notification.recipientName}`);
    console.log(`Correo: ${notification.recipientEmail}`);
    console.log(`Mensaje: ${notification.message}`);
    console.log("--------------------\n");
  }
}
