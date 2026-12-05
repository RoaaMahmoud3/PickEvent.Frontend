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

  // Localized reasons returned by the backend.
  displayReasons?: string[] | null;

  // Arabic reasons for reactive language switching.
  reasonsAr?: string[] | null;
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
