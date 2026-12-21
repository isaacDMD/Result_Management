export function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  return url.origin;
}
