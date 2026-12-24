const TOKEN_KEY = 'authToken';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);

/** Authorization header for plain fetch() calls (axios clients add it automatically). */
export const authHeaders = (): Record<string, string> => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const saveSession = (data: { user: unknown; userType: string; token?: string }) => {
  localStorage.setItem('user', JSON.stringify(data.user));
  if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem('userType', data.userType);
  if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
};

export const clearSession = () => {
  ['user', 'userType', TOKEN_KEY, 'token'].forEach((k) => localStorage.removeItem(k));
};
