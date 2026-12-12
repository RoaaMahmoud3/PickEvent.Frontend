import type { PlannerBasketItemResult, PlannerIssue } from './day-planner.model';

// ========================================
// PURCHASE OPERATION STATUS
// ========================================

export type PlannerPurchaseStatus =
  | 'validating'
  | 'adding'
  | 'completed'
  | 'validationRejected'
  | 'priceChanged'
  | 'existingItems'
  | 'error';

// ========================================
// PURCHASE REPORT
// ========================================

export interface PlannerPurchaseReport {
  status: PlannerPurchaseStatus;

  // Revision associated with the latest
  // purchase review.
  //
  // Review-only feedback becomes stale when
  // the current planner revision changes.

  reviewRevision: number;

  // Actual mutation outcomes belong to the
  // completed purchase operation.
  //
  // They remain available independently of
  // later purchase selection changes.

  items: PlannerBasketItemResult[];

  // Purchase-specific server feedback.
  //
  // Plan and activity issues are presented
  // by their respective planner components.

  issues: PlannerIssue[];

  errorCodes: string[];

  // Selected activities whose age requirement changed during fresh server validation.
  // Previous confirmation must not authorize a purchase under the new requirement.

  ageRequirementChangedEventIds: number[];
}

// ========================================
// BASKET REVIEW
// ========================================

export interface PlannerBasketReviewItem {
  key: string;

  currentQuantity: number;
}
