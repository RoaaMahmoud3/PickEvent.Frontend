export interface UserInterestResponse {
  id: number;
  name: string;
  imageUrl: string | null;
}

export interface UpdateInterestsRequest {
  categoryIds: number[];
}