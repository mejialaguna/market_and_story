/** True only for paths on this site. Rejects "//host" and "/\host", which browsers treat as other sites. */
export function isInternalPath(href: string | undefined): href is string {
  return href !== undefined && /^\/(?![/\\])/.test(href);
}
