export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;

  // Stored translations
  nameAr?: string | null;
  nameEn?: string | null;

  descriptionAr?: string | null;
  descriptionEn?: string | null;

  // Localized display values
  displayName?: string | null;
  displayDescription?: string | null;
}