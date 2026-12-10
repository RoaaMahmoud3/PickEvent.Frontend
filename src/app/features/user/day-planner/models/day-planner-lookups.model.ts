import type { CategoryResponse } from '../../categories/models/category.model';

export interface PlannerCityResponse {
  id: number;
  name: string;
  nameAr: string | null;
  nameEn: string | null;
}

export interface PlannerAreaResponse extends PlannerCityResponse {
  cityId: number;
}

export interface PlannerLocationsResponse {
  cities: PlannerCityResponse[];
  areas: PlannerAreaResponse[];
}

export interface PlannerLookups extends PlannerLocationsResponse {
  categories: CategoryResponse[];
}
