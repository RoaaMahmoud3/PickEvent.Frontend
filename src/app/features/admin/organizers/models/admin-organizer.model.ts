import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// ORGANIZER RESPONSE
// ========================================

export interface AdminOrganizerResponse {
  id: number;

  name: string;

  nameAr: string | null;

  nameEn: string | null;
}

// ========================================
// CREATE ORGANIZER
// ========================================

export interface CreateAdminOrganizerRequest {
  name: string;

  translations?: ContentTranslations;
}
