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

  unitPrice: number;
  totalPrice: number;

  isAvailable: boolean;
  availabilityMessage: string | null;
}

export interface BasketEventResponse {
  id: number;
  title: string;
  imageUrl: string | null;
}

export interface BasketSessionResponse {
  id: number;
  startDateTime: string;
  endDateTime: string | null;
}

export interface BasketTicketPackageResponse {
  id: number;
  name: string;
}