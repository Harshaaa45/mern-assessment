'use client';

// State Management Choice: React Context API
// Chosen because:
// 1. No extra dependencies needed
// 2. Perfect for auth state (read often, written rarely)
// 3. Avoids prop drilling across admin pages
// 4. Lightweight vs Redux for this scope

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getToken, setToken, clearToken } from '@/lib/auth';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

interface AuthContextType {
  isLoggedIn: boolean;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);

  useEffect(() => {
    // Rehydrate auth state from localStorage on page refresh
    const stored = getToken();
    if (stored) setTokenState(stored);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
    const jwt = res.data.token;
    setToken(jwt);
    setTokenState(jwt);
  };

  const logout = () => {
    clearToken();
    setTokenState(null);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn: !!token, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
