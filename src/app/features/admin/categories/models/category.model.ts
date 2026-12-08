import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// CATEGORY RESPONSE
// ========================================

export interface Category {
  id: number;

  name: string;

  description: string | null;

  imageUrl: string | null;

  // Stored translations
  nameAr: string | null;

  nameEn: string | null;

  descriptionAr: string | null;

  descriptionEn: string | null;

  // Localized display values
  displayName: string;

  displayDescription: string | null;
}

// ========================================
// CREATE CATEGORY
// ========================================

export interface CreateCategoryRequest {
  name: string;

  description: string | null;

  imageUrl: string | null;

  translations: ContentTranslations;
}

// ========================================
// UPDATE CATEGORY
// ========================================

export interface UpdateCategoryRequest {
  name: string;

  description: string | null;

  imageUrl: string | null;

  translations?: ContentTranslations;

  expectedVersion: string;
}
