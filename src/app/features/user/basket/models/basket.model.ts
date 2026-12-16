export interface BasketResponse {
  itemCount: number;
  totalQuantity: number;
  expiresAt: string | null;
  totalPrice: number;
  items: BasketItemResponse[];
}

export interface BasketItemResponse {
  itemId: string;

  event: BasketEventResponse;

  session: BasketSessionResponse | null;

  ticketPackage: BasketTicketPackageResponse | null;

  quantity: number;
  minimumQuantity: number;
  maximumQuantity: number;
  availableQuantity: number;
  requiresTimeSlot: boolean;
  visitorConfirmationCategory?: string | null;

  unitPrice: number;
  totalPrice: number;

  isAvailable: boolean;
  availabilityMessage: string | null;

  // Localized availability
  availabilityCode?: string | null;
  availabilityMessageAr?: string | null;
  displayAvailabilityMessage?: string | null;
}

export interface BasketEventResponse {
  id: number;
  title: string;
  imageUrl: string | null;

  // Stored translations
  titleAr?: string | null;
  titleEn?: string | null;

  // Localized display value
  displayTitle?: string | null;
}

export interface BasketSessionResponse {
  id: number;
  startDateTime: string;
  endDateTime: string | null;
}

export interface BasketTicketPackageResponse {
  id: number;
  name: string;

  // Stored translations
  nameAr?: string | null;
  nameEn?: string | null;

  // Localized display value
  displayName?: string | null;
}