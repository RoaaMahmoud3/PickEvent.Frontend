import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// AREA RESPONSE
// ========================================

export interface AdminAreaResponse {
  id: number;

  name: string;

  nameAr: string | null;

  nameEn: string | null;
}

// ========================================
// CREATE AREA
// ========================================

export interface CreateAdminAreaRequest {
  cityId: number;

  name: string;

  translations?: ContentTranslations;
}
