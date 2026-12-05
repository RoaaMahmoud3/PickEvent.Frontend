export interface FavoriteEventResponse {
  eventId: number;
  title: string;
  imageUrl: string | null;
  price: number;
  currency: string;
  isAvailable: boolean;

  // Localized display value
  displayTitle?: string | null;
}