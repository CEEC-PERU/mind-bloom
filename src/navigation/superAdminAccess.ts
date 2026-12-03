// Presentation gate only. The supplied identity must come from the verified
// backend endpoint; all backend operations still require server authorization.
export function isGlobalIdentity(value: unknown, authenticatedUserId: number): boolean {
  if (!Number.isSafeInteger(authenticatedUserId) || authenticatedUserId <= 0 || !value || typeof value !== 'object') return false;
  const identity = value as { id?: unknown; role?: unknown; global?: unknown };
  return identity.id === authenticatedUserId && identity.role === 'superadmin' && identity.global === true;
}

export function isVerifiedGlobalSession(verified: {token:string;id:number}|null, token:string|null|undefined, id:number|undefined): boolean {
  return !!verified && !!token && verified.token===token && verified.id===id;
}
