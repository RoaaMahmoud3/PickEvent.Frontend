export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  createdAt: string;
}

export interface AdminUserQueryParams {
  pageNumber?: number;
  pageSize?: number;
}