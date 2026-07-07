// Minimal API client. All requests share credentials so the HTTP-only
// session cookie is sent automatically. Screens are built on top of this.

const BASE = '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = await res.json();
      message = Array.isArray(data.message)
        ? data.message.join(', ')
        : (data.message ?? message);
    } catch {
      // non-JSON error body; keep statusText
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface AuthUser {
  id: string;
  email: string;
}

export interface Team {
  id: string;
  name: string;
  createdAt: string;
  modifiedAt: string;
  ticketCount: number;
  epicCount: number;
}

export interface Epic {
  id: string;
  teamId: string;
  title: string;
  description: string | null;
  createdAt: string;
  modifiedAt: string;
  ticketCount: number;
}

export type TicketType = 'bug' | 'feature' | 'fix';
export type TicketState =
  | 'new'
  | 'ready_for_implementation'
  | 'in_progress'
  | 'ready_for_acceptance'
  | 'done';

export interface Ticket {
  id: string;
  teamId: string;
  type: TicketType;
  state: TicketState;
  epicId: string | null;
  epicTitle: string | null;
  title: string;
  body: string;
  createdAt: string;
  modifiedAt: string;
  createdById: string;
  createdByEmail: string | null;
}

export interface TicketFilters {
  type?: TicketType;
  epicId?: string;
  q?: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  authorEmail: string | null;
  body: string;
  createdAt: string;
}

export const api = {
  signup: (email: string, password: string) =>
    request<{ message: string }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => request<{ user: AuthUser }>('/auth/me'),
  verify: (token: string) =>
    request<{ message: string }>(`/auth/verify?token=${encodeURIComponent(token)}`, {
      method: 'POST',
    }),
  resendVerification: (email: string) =>
    request<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // --- teams ---
  listTeams: () => request<Team[]>('/teams'),
  createTeam: (name: string) =>
    request<Team>('/teams', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  renameTeam: (id: string, name: string) =>
    request<Team>(`/teams/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  deleteTeam: (id: string) =>
    request<void>(`/teams/${id}`, { method: 'DELETE' }),

  // --- epics ---
  listEpics: (teamId: string) =>
    request<Epic[]>(`/epics?teamId=${encodeURIComponent(teamId)}`),
  createEpic: (teamId: string, title: string, description: string) =>
    request<Epic>('/epics', {
      method: 'POST',
      body: JSON.stringify({ teamId, title, description }),
    }),
  updateEpic: (id: string, title: string, description: string) =>
    request<Epic>(`/epics/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title, description }),
    }),
  deleteEpic: (id: string) =>
    request<void>(`/epics/${id}`, { method: 'DELETE' }),

  // --- tickets ---
  listTickets: (teamId: string, filters: TicketFilters = {}) => {
    const params = new URLSearchParams({ teamId });
    if (filters.type) params.set('type', filters.type);
    if (filters.epicId) params.set('epicId', filters.epicId);
    if (filters.q) params.set('q', filters.q);
    return request<Ticket[]>(`/tickets?${params.toString()}`);
  },
  getTicket: (id: string) => request<Ticket>(`/tickets/${id}`),
  createTicket: (input: {
    teamId: string;
    type: TicketType;
    title: string;
    body: string;
    epicId: string | null;
  }) =>
    request<Ticket>('/tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateTicket: (
    id: string,
    patch: Partial<{
      teamId: string;
      type: TicketType;
      state: TicketState;
      epicId: string | null;
      title: string;
      body: string;
    }>,
  ) =>
    request<Ticket>(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteTicket: (id: string) =>
    request<void>(`/tickets/${id}`, { method: 'DELETE' }),

  // --- comments ---
  listComments: (ticketId: string) =>
    request<Comment[]>(`/tickets/${ticketId}/comments`),
  addComment: (ticketId: string, body: string) =>
    request<Comment>(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
};
