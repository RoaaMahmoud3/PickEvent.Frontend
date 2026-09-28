import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AudioService {
  private readonly sounds = {
    success: new Audio('/audio/success.mp3'),
    error: new Audio('/audio/error.mp3'),
    remove: new Audio('/audio/remove.mp3'),
  };

  private volume = 1.0;

  constructor() {
    Object.values(this.sounds).forEach((audio) => {
      audio.volume = this.volume;
      audio.preload = 'auto';
    });
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));

    Object.values(this.sounds).forEach((audio) => {
      audio.volume = this.volume;
    });
  }

  playSuccess(): void {
    this.play(this.sounds.success);
  }

  playError(): void {
    this.play(this.sounds.error);
  }

  playRemove(): void {
    this.play(this.sounds.remove);
  }

  private play(audio: HTMLAudioElement): void {
    audio.currentTime = 0;

    audio.play().catch(() => {
      // Ignore browser autoplay restrictions.
    });
  }
}