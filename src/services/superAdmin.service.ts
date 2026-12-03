// No default network client or endpoint mounting is provided. The application
// must inject an authenticated, authorized transport after backend review.
export type AdminRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  path: string;
  headers: { Authorization: string };
  body?: unknown;
  signal?: AbortSignal;
};
export type AdminResponse = { status: number; data: unknown };
export type AdminTransport = (request: AdminRequest) => Promise<AdminResponse>;
type UserFilter = { clientId?: number; roleId?: number };
type NewUser = { email: string; password: string; role_id: number; client_id: number };

function validId(id: number): number {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid identifier');
  return id;
}

export function createSuperAdminService(transport: AdminTransport, getToken: () => string | null) {
  async function request(method: AdminRequest['method'], path: string, body?: unknown, signal?: AbortSignal): Promise<unknown> {
    const token = getToken();
    if (typeof transport !== 'function' || !token) throw new Error('Authenticated transport required');
    const response = await transport({ method, path, headers: { Authorization: token }, ...(body === undefined ? {} : { body }), ...(signal ? { signal } : {}) });
    if (!response || !Number.isInteger(response.status) || response.status < 200 || response.status >= 300) throw new Error('Administrative request failed');
    return response.data;
  }
  const clients = '/api/superadmin/clients';
  const users = '/api/superadmin/users';
  const campaigns = '/api/superadmin/campaigns';
  const courses = '/api/superadmin/courses';
  const modules = '/api/superadmin/modules';
  const flashcards = '/api/superadmin/flashcards';
  const evaluations = '/api/superadmin/evaluations';
  const prequizzes = '/api/superadmin/prequizzes';
  const quizzes = '/api/superadmin/quizzes';
  return {
    getIdentity: (signal?: AbortSignal) => request('GET', '/api/superadmin/identity', undefined, signal),
    listAssignableRoles: (signal?: AbortSignal) => request('GET', '/api/superadmin/identity/roles', undefined, signal),
    listClients: (signal?: AbortSignal) => request('GET', clients, undefined, signal),
    getClient: async (id: number, signal?: AbortSignal) => request('GET', `${clients}/${validId(id)}`, undefined, signal),
    createClient: (name: string) => request('POST', clients, { name }),
    updateClient: async (id: number, name: string) => request('PUT', `${clients}/${validId(id)}`, { name }),
    listUsers: (filter: UserFilter = {}, signal?: AbortSignal) => {
      const params: string[] = [];
      if (filter.clientId !== undefined) params.push(`client_id=${validId(filter.clientId)}`);
      if (filter.roleId !== undefined) params.push(`role_id=${validId(filter.roleId)}`);
      return request('GET', `${users}${params.length ? `?${params.join('&')}` : ''}`, undefined, signal);
    },
    getUser: async (id: number, signal?: AbortSignal) => request('GET', `${users}/${validId(id)}`, undefined, signal),
    getUserProfile: async (id: number, signal?: AbortSignal) => request('GET', `${users}/${validId(id)}/profile`, undefined, signal),
    updateUserProfile: async (id: number, first_name: string, last_name: string) => request('PUT', `${users}/${validId(id)}/profile`, { first_name, last_name }),
    createUser: (user: NewUser) => request('POST', users, user),
    updateUser: async (id: number, email: string) => request('PATCH', `${users}/${validId(id)}`, { email }),
    setBlocked: async (id: number, blocked: boolean) => request('PUT', `${users}/${validId(id)}/block`, { is_blocked: blocked }),
    setRole: async (id: number, roleId: number) => request('PUT', `${users}/${validId(id)}/role`, { role_id: validId(roleId) }),
    listCampaigns: (signal?: AbortSignal) => request('GET', campaigns, undefined, signal),
    createCampaign: (name: string) => request('POST', campaigns, { name }),
    updateCampaign: async (id: number, name: string) => request('PUT', `${campaigns}/${validId(id)}`, { name }),
    getCampaign: async (id: number, signal?: AbortSignal) => request('GET', `${campaigns}/${validId(id)}`, undefined, signal),
    listCourses: (signal?: AbortSignal) => request('GET', courses, undefined, signal),
    getCourse: async (id: number, signal?: AbortSignal) => request('GET', `${courses}/${validId(id)}`, undefined, signal),
    listModules: (signal?: AbortSignal) => request('GET', modules, undefined, signal),
    getModule: async (id: number, signal?: AbortSignal) => request('GET', `${modules}/${validId(id)}`, undefined, signal),
    listFlashcards: (signal?: AbortSignal) => request('GET', flashcards, undefined, signal),
    getFlashcard: async (id: number, signal?: AbortSignal) => request('GET', `${flashcards}/${validId(id)}`, undefined, signal),
    listEvaluations: (signal?: AbortSignal) => request('GET', evaluations, undefined, signal),
    listPrequizzes: (signal?: AbortSignal) => request('GET', prequizzes, undefined, signal),
    listQuizzes: (signal?: AbortSignal) => request('GET', quizzes, undefined, signal),
  };
}
