export interface Notification {
  recipientName: string;
  recipientEmail: string;
  message: string;
}

export interface Notifier {
  notify(notification: Notification): Promise<void>;
}
