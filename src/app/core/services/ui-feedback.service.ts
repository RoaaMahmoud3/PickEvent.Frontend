import { inject, Injectable } from '@angular/core';
import { ToastrService } from '@openng/ngx-toastr';

import { AudioService } from './audio.service';
import { TranslationService } from './translation.service';

@Injectable({
  providedIn: 'root',
})
export class UiFeedbackService {
  private readonly toastr = inject(ToastrService);
  private readonly audio = inject(AudioService);
  private readonly translation = inject(TranslationService);

  success(message: string, title?: string): void {
    this.toastr.success(message, title ?? this.translation.t('feedback.success'));

    this.audio.playSuccess();
  }

  error(message: string, title?: string): void {
    this.toastr.error(message, title ?? this.translation.t('feedback.error'));

    this.audio.playError();
  }

  warning(message: string, title?: string): void {
    this.toastr.warning(message, title ?? this.translation.t('feedback.warning'));

    this.audio.playError();
  }

  remove(message: string, title?: string): void {
    this.toastr.success(message, title ?? this.translation.t('feedback.removed'));

    this.audio.playRemove();
  }

  info(message: string, title?: string): void {
    this.toastr.info(message, title ?? this.translation.t('feedback.info'));
  }
}
