import axios from 'axios';

// Adresse relative par défaut (redirigée par Vite) ; VITE_API_URL permet de viser un autre serveur
const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
});

// Intercepteur pour injecter automatiquement le token JWT d'accès
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Variable pour gérer les requêtes en file d'attente pendant le rafraîchissement
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Intercepteur de réponse pour gérer le renouvellement automatique (refresh_token) ou redirection 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // ✅ Erreur réseau (backend éteint, timeout) → on rejette sans toucher à la session
    if (!error.response) {
      console.warn('[API] Erreur réseau (backend inaccessible) — session conservée.');
      return Promise.reject(error);
    }

    // Si l'erreur est 401 (token invalide ou expiré)
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Éviter de boucler sur les endpoints d'authentification
      if (
        originalRequest.url?.includes('/users/login/') ||
        originalRequest.url?.includes('/token/refresh/')
      ) {
        return Promise.reject(error);
      }

      const refreshToken = localStorage.getItem('refresh_token');

      // ✅ Si aucun refresh_token, on ne redirige QUE si on est sur une page protégée critique
      // et non sur un simple polling de notifications
      const isSilentRoute =
        originalRequest.url?.includes('/breakdowns/pending') ||
        originalRequest.url?.includes('/mecanicien/kpis') ||
        originalRequest.url?.includes('/breakdowns/');

      if (!refreshToken) {
        if (!isSilentRoute) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Renouvellement automatique du token d'accès
        const refreshResponse = await axios.post(`${API_URL}/users/token/refresh/`, {
          refresh: refreshToken,
        });

        const newAccessToken = refreshResponse.data.access;
        const newRefreshToken = refreshResponse.data.refresh;

        localStorage.setItem('token', newAccessToken);
        if (newRefreshToken) {
          localStorage.setItem('refresh_token', newRefreshToken);
        }

        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshError: any) {
        processQueue(refreshError, null);

        // ✅ Le refresh a échoué → session réellement expirée → déconnexion propre
        const isRefreshExpired =
          refreshError.response?.status === 401 ||
          refreshError.response?.status === 400;

        if (isRefreshExpired) {
          localStorage.removeItem('token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const auth = {
  login: (credentials: any) => api.post('/users/login/', credentials),
  register: (userData: any) => api.post('/users/register/', userData),
  google: (token: string) => api.post('/users/auth/google/', { token }),
  refreshToken: (refresh: string) => api.post('/users/token/refresh/', { refresh }),
};

export const breakdowns = {
  report: (data: any) => api.post('/breakdowns/', data),
  getPending: (lat: number, lon: number, radius: number = 50, page: number = 1) =>
    api.get(`/breakdowns/pending/?lat=${lat}&lon=${lon}&radius=${radius}&page=${page}`),
  accept: (id: number) => api.patch(`/breakdowns/${id}/accept/`),
  updateStatus: (id: number, status: string) => api.patch(`/breakdowns/${id}/`, { status }),
  rate: (id: number, ratingData: { rating: number; comment: string }) => 
    api.post(`/breakdowns/${id}/rate/`, ratingData),
};

export const mechanic = {
  getKPIs: () => api.get('/mecanicien/kpis/'),
  toggleAvailability: () => api.post('/mecanicien/toggle-availability/'),
  getAssignedMissions: (lat: number, lon: number) => api.get(`/breakdowns/?active=true&lat=${lat}&lon=${lon}`),
};

export default api;
