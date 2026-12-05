import { inject, Injectable } from '@angular/core';

import { LanguageService } from '../../../../core/services/language.service';

import { RecommendationExplanationResponse } from '../models/recommendation.model';

// ========================================
// BACKEND RECOMMENDATION REASONS
// ========================================

const ARABIC_REASONS: Readonly<Record<string, string>> = {
  "You've already shown strong interest in this event.":
    'أبديت اهتمامًا كبيرًا بهذه الفعالية من قبل.',

  "You've viewed this event recently.": 'شاهدت هذه الفعالية مؤخرًا.',

  'Matches event categories you tend to enjoy.': 'تتوافق مع أنواع الفعاليات التي تفضلها.',

  "Matches organizers you've engaged with before.":
    'تتوافق مع منظمي الفعاليات الذين تفاعلت معهم من قبل.',

  'Matches areas you tend to explore.': 'تتوافق مع المناطق التي تميل إلى استكشافها.',

  "Fits moods you've responded positively to.": 'تتناسب مع الأجواء التي تفاعلت معها بشكل إيجابي.',

  'People with similar activity also showed interest in this event.':
    'أبدى مستخدمون لديهم نشاط مشابه اهتمامًا بهذه الفعالية.',

  'Getting recent interest from other users.': 'تحظى باهتمام متزايد من المستخدمين مؤخرًا.',

  'Popular with other PickEvent users.': 'تحظى بشعبية بين مستخدمي PickEvent.',

  'It is positively rated.': 'حصلت على تقييمات إيجابية.',

  'Picked to give you something different to discover.': 'اخترنا لك تجربة مختلفة لتكتشفها.',

  'Suggested to help you discover something new while we learn your preferences.':
    'نقترح عليك تجربة جديدة بينما نتعرف على تفضيلاتك.',

  'Suggested to help us learn what kinds of events you enjoy.':
    'نقترح هذه الفعالية لنتعرف على أنواع الفعاليات التي تستمتع بها.',

  'Included to add variety to your recommendations.': 'أضفنا هذه الفعالية لتنويع توصياتك.',

  'Matches preferences reflected in your activity.': 'تتوافق مع التفضيلات المستنتجة من نشاطك.',

  // Mood reasons
  'Matches your Laugh & Chill mood.': 'يتناسب مع مزاجك الحالي: المرح والاسترخاء.',

  'Matches your Live Energy mood.': 'يتناسب مع مزاجك الحالي: الحيوية والحماس.',

  'Matches your Creative mood.': 'يتناسب مع مزاجك الحالي: الإبداع.',

  'Matches your Adventure mood.': 'يتناسب مع مزاجك الحالي: المغامرة.',

  'Matches your Calm & Cozy mood.': 'يتناسب مع مزاجك الحالي: الهدوء والراحة.',

  'Matches your Family Time mood.': 'يتناسب مع مزاجك الحالي: الوقت العائلي.',

  'Matches your Date Night mood.': 'يتناسب مع مزاجك الحالي: الأجواء الرومانسية.',

  'Matches your selected mood.': 'يتناسب مع مزاجك الحالي: المزاج المختار.',
};

@Injectable({
  providedIn: 'root',
})
export class RecommendationDisplayService {
  private readonly languageService = inject(LanguageService);

  reasons(explanation: RecommendationExplanationResponse): string[] {
    if (this.languageService.language() !== 'ar') {
      return [...explanation.reasons];
    }

    return explanation.reasons.map((reason, index) => {
      const translated = ARABIC_REASONS[reason];

      if (typeof translated === 'string') {
        return translated;
      }

      const displayReason = explanation.displayReasons?.[index];

      // Use backend Arabic display text when
      // an unmapped reason is already translated.

      if (displayReason && /[\u0600-\u06FF]/.test(displayReason)) {
        return displayReason;
      }

      return reason;
    });
  }
}
