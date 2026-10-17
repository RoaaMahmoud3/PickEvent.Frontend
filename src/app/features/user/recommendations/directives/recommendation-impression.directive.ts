import {
  AfterViewInit,
  Directive,
  ElementRef,
  inject,
  Input,
  OnChanges,
  OnDestroy,
} from '@angular/core';

import { RecommendationImpressionTrackerService } from '../services/recommendation-impression-tracker.service';

@Directive({
  selector: '[appRecommendationImpression]',
  standalone: true,
})
export class RecommendationImpressionDirective
  implements AfterViewInit, OnChanges, OnDestroy
{
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly tracker = inject(RecommendationImpressionTrackerService);

  private observer?: IntersectionObserver;
  private viewInitialized = false;

  @Input() recommendationBatchId: string | null = null;
  @Input() recommendationEventId: number | null = null;

  ngAfterViewInit(): void {
    this.viewInitialized = true;
    this.observe();
  }

  ngOnChanges(): void {
    if (this.viewInitialized) {
      this.observe();
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  private observe(): void {
    this.disconnect();

    if (
      !this.recommendationBatchId ||
      !this.recommendationEventId ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    const batchId = this.recommendationBatchId;
    const eventId = this.recommendationEventId;

    this.observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (
          !entry?.isIntersecting ||
          entry.intersectionRatio < 0.5
        ) {
          return;
        }

        this.tracker.trackVisible(batchId, eventId);
      },
      {
        threshold: 0.5,
      },
    );

    this.observer.observe(this.elementRef.nativeElement);
  }

  private disconnect(): void {
    this.observer?.disconnect();
    this.observer = undefined;
  }
}