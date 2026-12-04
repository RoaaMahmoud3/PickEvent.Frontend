import { Component, inject } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';

import { LucideArrowLeft, LucideCompass } from '@lucide/angular';

import { ThemeService } from '../../../core/services/theme.service';
import { TranslationService } from '../../../core/services/translation.service';
import { AmbientBackgroundComponent } from '../ambient-background/ambient-background.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, LucideArrowLeft, LucideCompass, AmbientBackgroundComponent],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
})
export class NotFoundComponent {
  private readonly location = inject(Location);

  protected readonly themeService = inject(ThemeService);
  protected readonly translation = inject(TranslationService);

  goBack(): void {
    this.location.back();
  }
}
