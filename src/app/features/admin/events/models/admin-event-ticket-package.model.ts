import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// TICKET PACKAGE REQUEST
// ========================================

export interface AdminEventTicketPackageRequest {
  name: string;

  description: string | null;

  price: number;

  capacity: number;

  detailsJson: string | null;

  imageUrl: string | null;

  translations?: ContentTranslations;

  expectedVersion?: string;
}

// ========================================
// TICKET PACKAGE RESPONSE
// ========================================

export interface AdminEventTicketPackageResponse extends AdminEventTicketPackageRequest {
  id: number;

  eventId: number;

  availableTickets: number;

  status: string;

  linkedSessionIds?: number[];

  // Stored translations
  nameAr?: string | null;

  nameEn?: string | null;

  descriptionAr?: string | null;

  descriptionEn?: string | null;

  detailsTranslationsJson?: string | null;

  // Localized display values
  displayName?: string | null;

  displayDescription?: string | null;

  displayDetailsJson?: string | null;
}
