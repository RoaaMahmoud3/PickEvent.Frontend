export interface FavoriteEventResponse {
  eventId: number;
  title: string;
  imageUrl: string | null;
  price: number;
  currency: string;
  isAvailable: boolean;
}