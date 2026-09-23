import { environment } from '../../../environments/environment';

const fallbackImage = '/images/BgImgBig.png';

export function getImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl) return fallbackImage;

  const url = imageUrl.trim();

  if (!url) return fallbackImage;

  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }

  return `${environment.serverBaseUrl}/${url.replace(/^\/+/, '')}`;
}

export function handleImageError(event: Event): void {
  const image = event.target as HTMLImageElement;

  if (image.src.endsWith(fallbackImage)) return;

  image.src = fallbackImage;
}
