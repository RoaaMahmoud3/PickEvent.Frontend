export interface AdminEventSessionRequest {
  startDateTime: string;
  endDateTime: string | null;
  venue: string | null;
  hall: string | null;
  capacity: number;
  price: number;
  isBookableSeparately: boolean;
  detailsJson: string | null;
}

export interface AdminEventSessionResponse extends AdminEventSessionRequest {
  id: number;
  eventId: number;
  eventRecurrenceId: number | null;
  availableTickets: number;
  status: string;
}