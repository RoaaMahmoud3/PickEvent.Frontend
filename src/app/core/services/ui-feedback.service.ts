import { inject, Injectable } from '@angular/core';
import { ToastrService } from '@openng/ngx-toastr';

import { AudioService } from './audio.service';

@Injectable({
  providedIn: 'root',
})
export class UiFeedbackService {
  private readonly toastr = inject(ToastrService);
  private readonly audio = inject(AudioService);

  success(message: string, title = 'Success'): void {
    this.toastr.success(message, title);
    this.audio.playSuccess();
  }

  error(message: string, title = 'Error'): void {
    this.toastr.error(message, title);
    this.audio.playError();
  }
  warning(message: string, title = 'Warning'): void {
    this.toastr.warning(message, title);
    this.audio.playError();
  }

  remove(message: string, title = 'Removed'): void {
    this.toastr.success(message, title);
    this.audio.playRemove();
  }

  info(message: string, title = 'Info'): void {
    this.toastr.info(message, title);
  }
}
