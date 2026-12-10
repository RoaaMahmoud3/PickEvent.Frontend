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

  items: PlannerBasketItemResult[];

  issues: PlannerIssue[];

  errorCodes: string[];
}

// ========================================
// BASKET REVIEW
// ========================================

export interface PlannerBasketReviewItem {
  key: string;

  currentQuantity: number;
}
