export interface AdminAreaResponse {
  id: number;
  name: string;
}

export interface CreateAdminAreaRequest {
  cityId: number;
  name: string;
}