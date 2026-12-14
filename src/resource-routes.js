// Plain module (no JSX) so routing tests can import it in Node.
export const RESOURCES_LINK = "/recursos";

export function parseResourcePath(pathname) {
  if (/^\/recursos\/?$/.test(pathname)) return { slug: null };
  const match = pathname.match(/^\/recursos\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  return match ? { slug: match[1] } : null;
}
