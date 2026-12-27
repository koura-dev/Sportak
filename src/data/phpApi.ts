import { Platform } from 'react-native';
import { apiFetch, apiUpload, setAuthToken } from './client';
import {
  Captain,
  CaptainAccountProfile,
  CaptainDashboardSummary,
  CaptainSignupBasicData,
  CaptainSignupProfileData,
  CaptainTraineeItem,
  Chat,
  Exercise,
  FilterState,
  IssueReportInput,
  Message,
  Notification,
  Payment,
  PendingPaymentSummary,
  Plan,
  Program,
  SignupData,
  Subscription,
  Trainee,
  TraineeHomeSummary,
  UpdateTraineeData,
  UserRole,
  UserSettings,
} from './types';

async function uploadImageFile(uri: string, folder: string, mimeType?: string, fileName?: string): Promise<string> {
  const formData = new FormData();
  const cleanName = fileName || `upload_${Date.now()}.jpg`;
  const type = mimeType || 'image/jpeg';

  if (Platform.OS === 'web') {
    const resp = await fetch(uri);
    const blob = await resp.blob();
    formData.append('file', blob, cleanName);
  } else {
    formData.append('file', { uri, name: cleanName, type } as any);
  }
  formData.append('folder', folder);

  const res = await apiUpload<{ path: string }>('/uploads', formData);
  return res.path;
}

export const phpApi = {
  uploadImageFile,

  // AUTH
  async signIn(email: string, password: string) {
    const res = await apiFetch<{ token: string; role: UserRole; verified: boolean }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      false
    );
    setAuthToken(res.token);
    return { role: res.role, verified: res.verified };
  },

  async signUp(email: string, password: string, profile?: Record<string, unknown>) {
    const res = await apiFetch<{ token: string; role: UserRole; verified: boolean; user: unknown }>(
      '/auth/signup',
      { method: 'POST', body: JSON.stringify({ email, password, ...(profile ?? {}) }) },
      false
    );
    setAuthToken(res.token);
    return res;
  },

  async signOut() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
  },

  async getSession() {
    return apiFetch<{ isAuthenticated: boolean; role: UserRole; verified: boolean; email?: string }>('/auth/session');
  },

  async resetPassword(email: string) {
    await apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email }) }, false);
  },

  async completeTraineeSignup(data: SignupData) {
    return apiFetch<Trainee>('/auth/trainee-signup', { method: 'POST', body: JSON.stringify(data) });
  },

  async completeCaptainBasic(data: CaptainSignupBasicData) {
    await apiFetch('/auth/captain-basic', { method: 'POST', body: JSON.stringify(data) });
  },

  async completeCaptainProfile(data: CaptainSignupProfileData) {
    await apiFetch('/auth/captain-profile', { method: 'POST', body: JSON.stringify(data) });
  },

  async submitCaptainVerification(uri: string, opts?: { title?: string; mimeType?: string; fileName?: string }) {
    const fileUrl = await uploadImageFile(uri, 'certificates', opts?.mimeType, opts?.fileName);
    await apiFetch('/auth/captain-verification', {
      method: 'POST',
      body: JSON.stringify({ title: opts?.title ?? 'شهادة اعتماد مهنية', fileUrl }),
    });
  },

  async deleteAccount() {
    await apiFetch('/auth/account', { method: 'DELETE' });
    setAuthToken(null);
  },

  // TRAINEE
  getTraineeProfile: () => apiFetch<Trainee>('/trainee/profile'),
  updateTraineeProfile: (data: UpdateTraineeData) =>
    apiFetch<Trainee>('/trainee/profile', { method: 'PUT', body: JSON.stringify(data) }),
  getTraineeHome: () => apiFetch<TraineeHomeSummary>('/trainee/home'),

  // CAPTAINS & PLANS
  listCaptains: (filter?: FilterState, search?: string) => {
    const params = new URLSearchParams();
    if (search) params.set('query', search);
    if (filter?.selectedCategories?.length) params.set('category', filter.selectedCategories[0]);
    if (filter?.minRating) params.set('minRating', String(filter.minRating));
    if (filter?.verifiedOnly) params.set('verifiedOnly', '1');
    const qs = params.toString();
    return apiFetch<Captain[]>(`/captains${qs ? `?${qs}` : ''}`, {}, false);
  },
  getCaptainById: (id: string) => apiFetch<Captain>(`/captains/${id}`, {}, false),
  getPlansForCaptain: (captainId: string) => apiFetch<Plan[]>(`/captains/${captainId}/plans`, {}, false),
  getPlanById: (planId: string) => apiFetch<Plan & { captainName: string }>(`/plans/${planId}`, {}, false),
  getFavorites: () => apiFetch<Captain[]>('/favorites'),
  toggleFavorite: async (captainId: string) => {
    const res = await apiFetch<{ isFavorite: boolean }>(`/favorites/${captainId}/toggle`, { method: 'POST' });
    return res.isFavorite;
  },

  // CAPTAIN ACCOUNT
  getCaptainProfile: () => apiFetch<CaptainAccountProfile>('/captain/profile'),
  getCaptainDashboard: () => apiFetch<CaptainDashboardSummary>('/captain/dashboard'),
  listCaptainTrainees: () => apiFetch<CaptainTraineeItem[]>('/captain/trainees'),

  // SUBSCRIPTIONS & PAYMENTS
  getSubscriptions: () => apiFetch<Subscription[]>('/subscriptions'),
  createSubscription: (data: { captainId?: string; planId: string; paymentMethod: 'vodafone' | 'instapay' }) =>
    apiFetch<Subscription>('/subscriptions', { method: 'POST', body: JSON.stringify(data) }),
  getLatestPendingPayment: () => apiFetch<PendingPaymentSummary>('/payments/latest-pending'),
  submitPaymentReceipt: (data: { subscriptionId: string; receiptUrl: string; method: 'vodafone' | 'instapay' }) =>
    apiFetch<Payment>('/payments/receipt', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (id: string) => apiFetch<void>(`/payments/${id}/verify`, { method: 'POST' }),
  rejectPayment: (id: string) => apiFetch<void>(`/payments/${id}/reject`, { method: 'POST' }),

  // PROGRAMS
  getMyProgram: () => apiFetch<Program | null>('/programs/my'),
  getProgram: (id: string) => apiFetch<Program | null>(`/programs/${id}`),
  getTodayWorkout: () => apiFetch<any>('/programs/today'),
  getExerciseById: (id: string) => apiFetch<Exercise | null>(`/exercises/${id}`),
  toggleExerciseCompleted: (id: string) => apiFetch<void>(`/program-exercises/${id}/toggle`, { method: 'POST' }),

  // CHATS
  listChats: () => apiFetch<Chat[]>('/chats'),
  getMessages: (chatId: string) => apiFetch<Message[]>(`/chats/${chatId}/messages`),
  sendMessage: (chatId: string, text: string) =>
    apiFetch<Message>(`/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),

  // NOTIFICATIONS, SETTINGS, SUPPORT
  listNotifications: () => apiFetch<Notification[]>('/notifications'),
  markNotificationRead: (id: string) => apiFetch<void>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => apiFetch<void>('/notifications/read-all', { method: 'POST' }),
  getSettings: () => apiFetch<UserSettings>('/settings'),
  updateSettings: (partial: Partial<UserSettings>) =>
    apiFetch<UserSettings>('/settings', { method: 'PUT', body: JSON.stringify(partial) }),
  submitIssueReport: (input: IssueReportInput) =>
    apiFetch<void>('/support/report', { method: 'POST', body: JSON.stringify(input) }),
};
