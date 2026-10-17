import { EventResponse } from '../../events/models/event.model';

export type RecommendationMood =
  | 'LaughAndChill'
  | 'LiveEnergy'
  | 'CreativeMood'
  | 'AdventureMode'
  | 'CalmAndCozy'
  | 'FamilyTime'
  | 'DateNight'
  | 'SurpriseMe';

export interface RecommendationExplanationResponse {
  eventId: number;
  reasons: string[];
}

export interface RecommendedEventsResponse {
  batchId: string;
  events: EventResponse[];
  explanations: RecommendationExplanationResponse[];
}

export interface GenerateRecommendationsRequest {
  pageSize?: number;
  mood?: RecommendationMood | null;
  previousBatchId?: string | null;
}

export interface RecordRecommendationImpressionsRequest {
  batchId: string;
  eventIds: number[];
}