import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly storageKey = 'pickevent-theme';

  readonly theme = signal<ThemeMode>(this.getInitialTheme());

  readonly isDark = () => this.theme() === 'dark';

  toggleTheme(): void {
    this.setTheme(this.theme() === 'light' ? 'dark' : 'light');
  }

  setTheme(theme: ThemeMode): void {
    this.theme.set(theme);

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(this.storageKey, theme);
      } catch {
        // Theme still changes even if storage is blocked.
      }
    }
  }

  private getInitialTheme(): ThemeMode {
    if (typeof window === 'undefined') {
      return 'light';
    }

    try {
      const savedTheme = window.localStorage.getItem(this.storageKey);

      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
    } catch {
      // Continue with the default theme.
    }

    return 'light';
  }
}
