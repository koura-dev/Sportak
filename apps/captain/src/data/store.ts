/**
 * Typed wrappers over the Sportak API, grouped the way the screens use them.
 * Every function returns the API shape; screens that have no server fall back
 * to `mock.ts` through `useApiResource`.
 */

import { api, clearSession, isApiConfigured, loadSession, saveSession } from './api';

export { isApiConfigured };
export type { ApiError } from './api';

/* ------------------------------------------------------------------ types */

export type Role = 'trainee' | 'captain';

export type User = {
  id: string;
  role: Role;
  name: string;
  phone: string | null;
  email: string | null;
  avatarUrl: string | null;
  sport: string | null;
  city: string | null;
  level: string | null;
  goal: string | null;
  age: number | null;
  verified: boolean;
};

export type CaptainCard = {
  id: string;
  name: string;
  title: string;
  bio: string;
  category: string;
  tags: string[];
  rating: number;
  reviewsCount: number;
  traineesCount: number;
  experienceYears: number;
  achievements: string;
  avatarUrl: string | null;
  city: string | null;
  verified: boolean;
  priceFrom: number | null;
};

export type Plan = {
  id: string;
  captainId: string;
  name: string;
  description: string;
  price: number;
  period: string;
  popular: boolean;
  discount: string | null;
  features: string[];
  active: boolean;
};

export type Subscription = {
  id: string;
  traineeId: string;
  captainId: string;
  planId: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled' | 'rejected';
  price: number;
  period: string;
  startDate: string | null;
  endDate: string | null;
  paymentMethod: string | null;
  receiptUrl: string | null;
  note: string;
  createdAt: string;
  traineeName?: string;
  captainName?: string;
  planName?: string;
};

export type Session = {
  id: string;
  captainId: string;
  traineeId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes: string;
  traineeName?: string;
  captainName?: string;
};

export type Measurement = {
  id: string;
  traineeId: string;
  weight: number | null;
  height: number | null;
  bodyFat: number | null;
  chest: number | null;
  waist: number | null;
  arms: number | null;
  thighs: number | null;
  notes: string;
  loggedAt: string;
};

export type Review = {
  id: string;
  captainId: string;
  traineeId: string;
  traineeName?: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export type ProgramExercise = {
  id: string;
  exerciseId: string;
  name: string;
  muscleGroup: string | null;
  sets: string;
  reps: number;
  restSeconds: number;
  completed: boolean;
  orderIndex: number;
};

export type ProgramDay = {
  id: string;
  dayKey: string;
  name: string;
  workoutTitle: string;
  dayOrder: number;
  exercises: ProgramExercise[];
};

export type Program = {
  id: string;
  captainId: string;
  traineeId: string | null;
  name: string;
  description: string;
  isTemplate: boolean;
  active: boolean;
  createdAt: string;
  days: ProgramDay[];
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  readAt: string | null;
  createdAt: string;
};

export type Conversation = {
  id: string;
  peer: { id: string; name: string; avatarUrl: string | null; role: Role };
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type Tokens = { accessToken: string; refreshToken: string; accessTokenExpiresIn: number };

/* -------------------------------------------------------------------- auth */

export const auth = {
  async register(input: {
    role: Role;
    name: string;
    phone?: string;
    email?: string;
    password: string;
    sport?: string;
    city?: string;
    goal?: string;
    level?: string;
    title?: string;
    category?: string;
    experienceYears?: number;
  }) {
    const result = await api.post<{ user: User; tokens: Tokens }>('/api/auth/register', input, { auth: false });
    await saveSession(result.tokens);
    return result;
  },

  async login(identifier: string, password: string) {
    const result = await api.post<{ user: User; tokens: Tokens }>(
      '/api/auth/login',
      { identifier, password },
      { auth: false }
    );
    await saveSession(result.tokens);
    return result;
  },

  /** Exchanges a Google ID token (obtained in the app) for our own session. */
  resendVerification: () => api.post<{ ok: boolean; sent?: boolean; alreadyVerified?: boolean }>('/api/auth/resend-verification', {}),

  async google(idToken: string, role?: Role, phone?: string) {
    const result = await api.post<{ user: User; tokens: Tokens; isNewUser: boolean }>(
      '/api/auth/google',
      { idToken, role, phone },
      { auth: false }
    );
    await saveSession(result.tokens);
    return result;
  },

  async logout() {
    try {
      const { unregisterPush } = require('./push');
      await unregisterPush();
    } catch {
      // A device that cannot unregister still signs out.
    }
    const { refreshToken } = await loadSession();
    try {
      await api.post('/api/auth/logout', { refreshToken }, { auth: false });
    } finally {
      await clearSession();
    }
  },

  /** Deletes the account and everything on it, then clears the local session. */
  async deleteAccount() {
    await api.delete<{ ok: boolean }>('/api/me');
    await clearSession();
  },

  session: loadSession,
};

/* --------------------------------------------------------------- discovery */

export const captains = {
  list: (params: { q?: string; sport?: string; minPrice?: number; maxPrice?: number; verified?: boolean; sort?: 'rating' | 'price' | 'new'; page?: number; limit?: number } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query}` : '';
    return api.get<{ captains: CaptainCard[]; total: number; page: number }>(`/api/captains${suffix}`, { auth: false });
  },

  profile: (id: string) =>
    api.get<{
      captain: CaptainCard;
      plans: Plan[];
      reviews: Review[];
      certificates: { id: string; title: string; fileUrl: string }[];
      results: { id: string; title: string; duration: string; imageUrl: string | null }[];
    }>(`/api/captains/${id}`, { auth: false }),

  me: () => api.get<{ user: User; captain?: CaptainCard }>('/api/me'),

  updateMe: (input: Partial<{ name: string; avatarUrl: string; sport: string; city: string; level: string; goal: string; age: number; phone: string; email: string }>) =>
    api.patch<{ user: User }>('/api/me', input),

  updateProfile: (input: Partial<{ title: string; bio: string; category: string; tags: string[]; experienceYears: number; achievements: string }>) =>
    api.patch<{ profile: unknown }>('/api/captains/me', input),

  trainees: () => api.get<{ trainees: any[] }>('/api/captains/me/trainees'),

  dashboard: () =>
    api.get<{
      captain: CaptainCard;
      counts: { activeSubscriptions: number; pendingRequests: number; todaySessions: number };
      earnings: { thisMonth: number; lastMonth: number; pending: number };
      week: { day: string; sessions: number }[];
    }>('/api/captains/me/dashboard'),
};

/* ------------------------------------------------------------------- plans */

export const plans = {
  forCaptain: (captainId: string) => api.get<{ plans: Plan[] }>(`/api/plans?captainId=${captainId}`, { auth: false }),
  mine: () => api.get<{ plans: Plan[] }>('/api/plans?mine=true'),
  create: (input: Partial<Plan> & { name: string; price: number }) => api.post<{ plan: Plan }>('/api/plans', input),
  update: (id: string, input: Partial<Plan>) => api.patch<{ plan: Plan }>(`/api/plans/${id}`, input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/plans/${id}`),
};

/* ----------------------------------------------------------- subscriptions */

export const subscriptions = {
  create: (input: {
    planId: string;
    paymentMethod?: 'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay';
    reference?: string;
    receiptUrl?: string;
    note?: string;
  }) =>
    api.post<{ subscription: Subscription }>('/api/subscriptions', input),
  list: (status?: string) => api.get<{ subscriptions: Subscription[] }>(`/api/subscriptions${status ? `?status=${status}` : ''}`),
  get: (id: string) => api.get<{ subscription: Subscription }>(`/api/subscriptions/${id}`),
  approve: (id: string) => api.post<{ subscription: Subscription }>(`/api/subscriptions/${id}/approve`),
  reject: (id: string, reason?: string) => api.post<{ subscription: Subscription }>(`/api/subscriptions/${id}/reject`, { reason }),
  cancel: (id: string) => api.post<{ subscription: Subscription }>(`/api/subscriptions/${id}/cancel`),
};

/* ---------------------------------------------------------------- sessions */

export const sessions = {
  list: (params: { status?: string; from?: string; to?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value && query.set(key, String(value)));
    const suffix = query.toString() ? `?${query}` : '';
    return api.get<{ sessions: Session[] }>(`/api/sessions${suffix}`);
  },
  create: (input: { traineeId: string; scheduledAt: string; title?: string; durationMinutes?: number; notes?: string }) =>
    api.post<{ session: Session }>('/api/sessions', input),
  update: (id: string, input: Partial<{ scheduledAt: string; status: string; notes: string; title: string }>) =>
    api.patch<{ session: Session }>(`/api/sessions/${id}`, input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/sessions/${id}`),
};

/* ---------------------------------------------------------------- programs */

export const programs = {
  list: (params: { traineeId?: string; templates?: boolean } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && query.set(key, String(value)));
    const suffix = query.toString() ? `?${query}` : '';
    return api.get<{ programs: Program[] }>(`/api/programs${suffix}`);
  },
  get: (id: string) => api.get<{ program: Program }>(`/api/programs/${id}`),
  create: (input: { name: string; description?: string; traineeId?: string; isTemplate?: boolean; days?: { dayKey: string; name: string; workoutTitle?: string }[] }) =>
    api.post<{ program: Program }>('/api/programs', input),
  update: (id: string, input: Partial<{ name: string; description: string; traineeId: string | null; active: boolean; isTemplate: boolean }>) =>
    api.patch<{ program: Program }>(`/api/programs/${id}`, input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/programs/${id}`),
  addDay: (programId: string, input: { dayKey: string; name: string; workoutTitle?: string; dayOrder?: number }) =>
    api.post<{ day: ProgramDay }>(`/api/programs/${programId}/days`, input),
  removeDay: (dayId: string) => api.delete<{ ok: boolean }>(`/api/workout-days/${dayId}`),
  addExercise: (dayId: string, input: { exerciseId?: string; name?: string; muscleGroup?: string; sets?: string; reps?: number; restSeconds?: number }) =>
    api.post<{ exercise: ProgramExercise }>(`/api/workout-days/${dayId}/exercises`, input),
  updateExercise: (id: string, input: Partial<{ completed: boolean; sets: string; reps: number; restSeconds: number }>) =>
    api.patch<{ exercise: ProgramExercise }>(`/api/program-exercises/${id}`, input),
  removeExercise: (id: string) => api.delete<{ ok: boolean }>(`/api/program-exercises/${id}`),
  library: (params: { q?: string; muscle?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value && query.set(key, String(value)));
    return api.get<{ exercises: { id: string; name: string; muscleGroup: string | null }[] }>(`/api/exercises${query.toString() ? `?${query}` : ''}`);
  },
};

/* ---------------------------------------------------------------- progress */

export const progress = {
  list: (traineeId?: string) =>
    api.get<{ measurements: Measurement[] }>(`/api/progress${traineeId ? `?traineeId=${traineeId}` : ''}`),
  log: (input: Partial<Omit<Measurement, 'id' | 'traineeId' | 'loggedAt'>> & { loggedAt?: string; traineeId?: string }) =>
    api.post<{ measurement: Measurement }>('/api/progress', input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/progress/${id}`),
};

/* -------------------------------------------------------------------- chat */

export const chat = {
  conversations: () => api.get<{ conversations: Conversation[] }>('/api/conversations'),
  openWith: (userId: string) => api.post<{ conversationId: string }>('/api/conversations', { userId }),
  messages: (conversationId: string, before?: string) =>
    api.get<{ messages: Message[] }>(`/api/conversations/${conversationId}/messages${before ? `?before=${before}` : ''}`),
  send: (conversationId: string, text: string) =>
    api.post<{ message: Message }>(`/api/conversations/${conversationId}/messages`, { text }),
  markRead: (conversationId: string) => api.post<{ ok: boolean }>(`/api/conversations/${conversationId}/read`),
};

/* ----------------------------------------------------------------- reviews */

export const reviews = {
  forCaptain: (captainId: string) => api.get<{ reviews: Review[] }>(`/api/reviews?captainId=${captainId}`, { auth: false }),
  create: (input: { captainId: string; rating: number; comment?: string }) =>
    api.post<{ review: Review }>('/api/reviews', input),
  update: (id: string, input: { rating?: number; comment?: string }) => api.patch<{ review: Review }>(`/api/reviews/${id}`, input),
};

/* ------------------------------------------------------------- certificates */

export type CaptainCertificate = {
  id: string;
  title: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  hasFile: boolean;
  fileUrl: string;
  createdAt: string | null;
};

export const certificates = {
  mine: () => api.get<{ certificates: CaptainCertificate[] }>('/api/certificates/mine'),
  upload: (input: { title: string; mimeType: string; fileName: string; dataBase64: string }) =>
    api.post<{ certificate: CaptainCertificate }>('/api/certificates', input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/certificates/${id}`),
};

/* ---------------------------------------------------------------- bookings */

export type Booking = {
  id: string;
  captainId: string;
  traineeId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'pending' | 'confirmed' | 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes: string;
  traineeName?: string;
  captainName?: string;
};

export type AvailabilitySlot = { weekday: number; startTime: string; endTime: string };

export const bookings = {
  availability: (captainId: string) =>
    api.get<{ weekly: AvailabilitySlot[]; slots: string[]; slotMinutes: number; horizonDays: number }>(
      `/api/captains/${captainId}/availability`
    ),
  setAvailability: (weekly: AvailabilitySlot[]) => api.put<{ weekly: AvailabilitySlot[] }>('/api/captains/me/availability', { weekly }),
  create: (input: { captainId: string; startsAt: string; title?: string; notes?: string }) =>
    api.post<{ session: Booking }>('/api/bookings', input),
  list: (params: { status?: string; upcoming?: boolean; past?: boolean } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && value !== '' && query.set(key, String(value)));
    const suffix = query.toString() ? `?${query}` : '';
    return api.get<{ bookings: Booking[] }>(`/api/bookings${suffix}`);
  },
  confirm: (id: string) => api.post<{ session: Booking }>(`/api/bookings/${id}/confirm`),
  cancel: (id: string) => api.post<{ session: Booking }>(`/api/bookings/${id}/cancel`),
};

/* -------------------------------------------------------------- meal plans */

export type MealItem = { id: string; name: string; quantity: string };
export type Meal = { id: string; name: string; timeLabel: string; items: MealItem[] };
export type MealAdherence = { mealId: string; day: string; status: 'done' | 'skipped'; note: string };
export type MealPlan = {
  id: string;
  captainId: string;
  traineeId: string;
  captainName?: string;
  traineeName?: string;
  title: string;
  notes: string;
  active: boolean;
  createdAt: string | null;
  meals: Meal[];
  adherence: MealAdherence[];
};

export const mealPlans = {
  list: (params: { traineeId?: string; day?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value && query.set(key, String(value)));
    const suffix = query.toString() ? `?${query}` : '';
    return api.get<{ plans: MealPlan[] }>(`/api/meal-plans${suffix}`);
  },
  get: (id: string, day?: string) => api.get<{ plan: MealPlan }>(`/api/meal-plans/${id}${day ? `?day=${day}` : ''}`),
  create: (input: { traineeId: string; title: string; notes?: string; meals?: { name: string; timeLabel?: string; items?: { name: string; quantity?: string }[] }[] }) =>
    api.post<{ plan: MealPlan }>('/api/meal-plans', input),
  update: (id: string, input: { title?: string; notes?: string; active?: boolean }) =>
    api.patch<{ plan: MealPlan }>(`/api/meal-plans/${id}`, input),
  remove: (id: string) => api.delete<{ ok: boolean }>(`/api/meal-plans/${id}`),
  addMeal: (planId: string, input: { name: string; timeLabel?: string }) =>
    api.post<{ plan: MealPlan }>(`/api/meal-plans/${planId}/meals`, input),
  removeMeal: (mealId: string) => api.delete<{ ok: boolean }>(`/api/meals/${mealId}`),
  addItem: (mealId: string, input: { name: string; quantity?: string }) =>
    api.post<{ plan: MealPlan }>(`/api/meals/${mealId}/items`, input),
  removeItem: (itemId: string) => api.delete<{ ok: boolean }>(`/api/meal-items/${itemId}`),
  mark: (planId: string, input: { mealId: string; status: 'done' | 'skipped'; day?: string }) =>
    api.post<{ plan: MealPlan }>(`/api/meal-plans/${planId}/adherence`, input),
};

/* -------------------------------------------------------------------- misc */

export const misc = {
  notifications: () => api.get<{ notifications: { id: string; title: string; body: string; type: string; read: boolean; createdAt: string }[] }>('/api/notifications'),
  readNotification: (id: string) => api.post<{ ok: boolean }>(`/api/notifications/${id}/read`),
  readAllNotifications: () => api.post<{ ok: boolean }>('/api/notifications/read-all'),
  favorites: () => api.get<{ favorites: { id: string; captainId: string; name: string; title: string; rating: number }[] }>('/api/favorites'),
  addFavorite: (captainId: string) => api.post<{ ok: boolean }>('/api/favorites', { captainId }),
  removeFavorite: (captainId: string) => api.delete<{ ok: boolean }>(`/api/favorites/${captainId}`),
  config: () => api.get<{ payment: { vodafoneCashNumber: string; instapayAccount: string }; currency: string }>('/api/config', { auth: false }),
  report: (input: { category: string; subject: string; description?: string }) => api.post<{ report: { id: string } }>('/api/reports', input),
};
