// A decoded role is not proof of global authorization. Unknown roles must not
// silently inherit the student navigation while global identity is unavailable.
export function navigationForRole(role: unknown): 'student' | 'admin' | 'useradmin' | 'unverified' {
  if (role === 1) return 'student';
  if (role === 2) return 'admin';
  if (role === 3) return 'useradmin';
  return 'unverified';
}
