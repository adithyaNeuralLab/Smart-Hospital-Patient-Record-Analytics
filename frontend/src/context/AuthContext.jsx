import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loginApi, registerApi, revokeSessionApi } from '../services/api';

const AuthContext = createContext();

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes auto-logout

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smart_hospital_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const persistUser = useCallback((userData) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem('smart_hospital_user', JSON.stringify(userData));
    } else {
      localStorage.removeItem('smart_hospital_user');
    }
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      localStorage.setItem('smart_hospital_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const login = async (email, password, totpCode) => {
    setLoading(true);
    setError(null);
    try {
      const payload = totpCode ? { email, password, totpCode } : { email, password };
      const response = await loginApi(payload);
      const userData = response.data;
      if (userData?.requiresTwoFactor) {
        setLoading(false);
        return userData;
      }
      persistUser(userData);
      setLoading(false);
      return userData;
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Login failed. Please check credentials.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const register = async (userDataInput) => {
    setLoading(true);
    setError(null);
    try {
      const response = await registerApi(userDataInput);
      const userData = response.data;
      persistUser(userData);
      setLoading(false);
      return userData;
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const logout = useCallback(() => {
    const currentSessionId = user?.sessionId;
    if (currentSessionId) {
      revokeSessionApi(currentSessionId).catch(() => {});
    }
    persistUser(null);
  }, [user?.sessionId, persistUser]);

  // Automatic logout after 30 minutes of user inactivity
  useEffect(() => {
    if (!user) return undefined;
    let timerId;
    const resetTimer = () => {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        persistUser(null);
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }, INACTIVITY_LIMIT_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timerId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [user, persistUser]);

  const role = user?.role;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        register,
        logout,
        updateUser,
        isSuperAdmin: role === 'super_admin',
        isAdmin: role === 'admin' || role === 'super_admin',
        isDoctor: role === 'doctor' || role === 'admin' || role === 'super_admin',
        isNurse: role === 'nurse',
        isPharmacist: role === 'pharmacist',
        isLabTech: role === 'lab_tech',
        isPatient: role === 'patient',
        isStaff: Boolean(role && role !== 'patient'),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
