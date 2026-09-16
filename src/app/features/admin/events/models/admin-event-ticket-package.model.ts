export interface AdminEventTicketPackageRequest {
  name: string;
  description: string | null;
  price: number;
  capacity: number;
  detailsJson: string | null;
  imageUrl: string | null;
}

export interface AdminEventTicketPackageResponse extends AdminEventTicketPackageRequest {
  id: number;
  eventId: number;
  availableTickets: number;
  status: string;
}