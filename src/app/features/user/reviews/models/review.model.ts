export interface ReviewResponse {
  id: number;
  userId: number;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface ReviewRequest {
  rating: number;
  comment: string;
}