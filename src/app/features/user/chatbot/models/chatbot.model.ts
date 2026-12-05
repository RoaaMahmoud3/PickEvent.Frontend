import { BasketResponse } from '../../basket/models/basket.model';

import {
  BookingDetailsResponse,
  BookingListItemResponse,
  BookingSummaryResponse,
} from '../../booking/models/booking.model';

import { EventResponse, EventSessionResponse } from '../../events/models/event.model';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { RecommendationExplanationResponse } from '../../recommendations/models/recommendation.model';

export interface ChatRequest {
  conversationId: number | null;
  message: string;

  selectedEventId?: number;
}

export interface ChatResponse {
  conversationId: number;
  message: string;

  events: EventResponse[] | null;
  referencedEvents: EventRef[] | null;
  referencedSessions: SessionRef[] | null;
  referencedBookings: BookingRef[] | null;
  suggestedActions: SuggestedAction[] | null;
  sessions: EventSessionResponse[] | null;
  basket: BasketResponse | null;
  booking: BookingSummaryResponse | null;
  bookings: PaginatedResult<BookingListItemResponse> | null;
  bookingDetails: BookingDetailsResponse | null;
  recommendationBatchId: string | null;
  recommendationExplanations?: RecommendationExplanationResponse[] | null;
  searchContext: SearchContext | null;
}

export interface EventRef {
  id: number;
  title: string;
}

export interface SessionRef {
  id: number;
  eventId: number;
  startDateTime: string;
}

export interface BookingRef {
  id: number;
  bookingReference: string;
}

export interface SuggestedAction {
  type: string;
  label: string;
  eventId: number | null;
  bookingId: number | null;
}

export interface SearchContext {
  search: string | null;
  categoryId: number | null;
  cityId: number | null;
  areaId: number | null;
  maxPrice: number | null;
  freeOnly: boolean | null;
  date: string | null;
  sort: string | null;
  nextPage: number;
}

export interface ChatConversationSummaryResponse {
  id: number;
  createdAt: string;
  lastMessageAt: string;
}

export interface ChatConversationMessageResponse {
  id: number;
  role: string;
  content: string;
  createdAt: string;
}

export interface ChatConversationDetailsResponse {
  id: number;
  createdAt: string;
  lastMessageAt: string;
  messages: ChatConversationMessageResponse[];
}