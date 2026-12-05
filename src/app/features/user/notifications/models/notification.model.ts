export interface NotificationResponse {
  id: number;

  type: string;

  title: string;
  message: string;

  isRead: boolean;

  createdAt: string;

  relatedEntityType: string | null;
  relatedEntityId: number | null;

  // Localized display values
  displayTitle?: string | null;
  displayMessage?: string | null;
}