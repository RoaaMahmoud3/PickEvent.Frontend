export interface AdminIdNameResponse {
  id: number;
  name: string;
}

export type AdminEventStatus = 'Active' | 'Archived';

export interface AdminEventResponse {
  id: number;
  organizer: AdminIdNameResponse | null;
  title: string;
  description: string | null;
  category: AdminIdNameResponse;
  city: AdminIdNameResponse;
  area: AdminIdNameResponse | null;
  venue: string | null;
  hall: string | null;
  address: string | null;
  price: number;
  currency: string;
  capacity: number;
  availableTickets: number;
  isBigEvent: boolean;
  minimumAge: number | null;
  imageUrl: string | null;
  status: AdminEventStatus;
  createdAt: string;
  detailsJson: string | null;
  isFavorite: boolean;
  averageRating: number | null;
  reviewCount: number;
}

export interface AdminEventUpsertRequest {
  organizerId: number | null;
  title: string;
  description: string | null;
  categoryId: number;
  cityId: number;
  areaId: number | null;
  venue: string | null;
  hall: string | null;
  address: string | null;
  price: number;
  currency: string;
  capacity: number;
  isBigEvent: boolean;
  minimumAge: number | null;
  imageUrl: string | null;
  detailsJson: string | null;
}

export type AdminCreateEventRequest = AdminEventUpsertRequest;
export type AdminUpdateEventRequest = AdminEventUpsertRequest;