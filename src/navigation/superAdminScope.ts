export type Client = { id: number; name: string };
export type User = { id: number; email: string; clientId: number; role: 'student' | 'admin' | 'useradmin'; blocked: boolean };
export type Snapshot = { clients: Client[]; users: User[] };
export type RoleFilter = User['role'] | 'all';

export function selectScoped(snapshot: Snapshot, scope: number | null): Snapshot {
  return scope === null ? snapshot : {
    clients: snapshot.clients.filter(client => client.id === scope),
    users: snapshot.users.filter(user => user.clientId === scope),
  };
}

export function filterUsers(users: User[], role: RoleFilter, query: string): User[] {
  const normalized = query.trim().toLowerCase();
  return users.filter(user => (role === 'all' || user.role === role) && user.email.toLowerCase().includes(normalized));
}
