import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api, { auth } from '../services/api';

export interface User {
  id: number;
  email: string;
  username: string;
  role: string;
  is_staff?: boolean;
  full_name: string;
  telephone?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (credentials: any) => Promise<User | undefined>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  loginWithGoogle: (googleToken: string) => Promise<User | undefined>;
  updateAvatar: (avatarUrl: string) => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // ✅ Lecture synchrone de localStorage pour éviter le flash noir
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem('token')
  );
  // loading=false immédiatement car on lit localStorage de façon synchrone
  const [loading, setLoading] = useState<boolean>(false);

  // Hydrater le profil utilisateur si un token est présent sans objet user valide
  useEffect(() => {
    if (token && !user) {
      setLoading(true);
      api
        .get('/users/me/')
        .then((res) => {
          if (res.data) {
            const hydrated: User = {
              ...res.data,
              full_name:
                res.data.full_name ||
                `${res.data.first_name || ''} ${res.data.last_name || ''}`.trim() ||
                res.data.username,
            };
            setUser(hydrated);
            localStorage.setItem('user', JSON.stringify(hydrated));
          }
        })
        .catch(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          setToken(null);
          setUser(null);
        })
        .finally(() => setLoading(false));
    }
  }, [token, user]);

  // Le profil gardé sur l'appareil peut dater : nom et droits sont relus à l'ouverture
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const refresh = async () => {
      try {
        const res = await api.get<Partial<User>>('/users/me/');
        setUser((prev) => {
          if (!prev || !res.data?.full_name) return prev;
          const updated = { ...prev, ...res.data };
          localStorage.setItem('user', JSON.stringify(updated));
          return updated;
        });
      } catch {
        // Hors ligne : on garde le profil connu
      }
    };
    refresh();
  }, [token]);

  const login = async (credentials: any): Promise<User | undefined> => {
    try {
      const response = await auth.login(credentials);
      const { access, refresh, user: userData } = response.data;
      
      setToken(access);
      localStorage.setItem('token', access);
      if (refresh) {
        localStorage.setItem('refresh_token', refresh);
      }
      
      if (userData) {
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      }
      return userData;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const register = async (userData: any) => {
    try {
      const response = await auth.register(userData);
      // Depending on if register auto-logs in or just creates account
      // Assuming it returns user data
      const { user: newUser } = response.data;
      if (newUser) {
        // Optionnel: auto-login or just store user info
      }
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  };

  const updateAvatar = (avatarUrl: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, avatar_url: avatarUrl };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  const loginWithGoogle = async (googleToken: string): Promise<User | undefined> => {
    try {
      const response = await auth.google(googleToken);
      const { access, refresh, user: userData } = response.data;
      
      setToken(access);
      localStorage.setItem('token', access);
      if (refresh) {
        localStorage.setItem('refresh_token', refresh);
      }
      
      if (userData) {
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      }
      return userData;
    } catch (error) {
      console.error('Google login failed:', error);
      throw error;
    }
  };

  const updateUser = (updatedFields: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token,
    loading,
    login,
    register,
    logout,
    loginWithGoogle,
    updateAvatar,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
