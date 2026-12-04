import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgxSpinnerComponent } from 'ngx-spinner';

import { LanguageService } from './core/services/language.service';

@Component({
  imports: [RouterOutlet, NgxSpinnerComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('pickevent-frontend');

  constructor() {
    inject(LanguageService);
  }
}
