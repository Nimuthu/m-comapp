import { SERVER_BASE_URL } from '@/constants/config';

// The API returns image paths relative to the server, e.g. "assets/images/productimages/x.jpg".
export function toServerUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SERVER_BASE_URL}/${encodeURI(path.replace(/^\/+/, ''))}`;
}
