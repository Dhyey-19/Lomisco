import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);

  // Helper to get token from either storage
  const getStoredToken = () => {
    return localStorage.getItem('lomisco_token') || sessionStorage.getItem('lomisco_token');
  };

  // Check existing session on load
  const verifySession = useCallback(async () => {
    const savedToken = getStoredToken();
    const isRemembered = !!localStorage.getItem('lomisco_token');
    setRememberMe(isRemembered);

    if (!savedToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${savedToken}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setUser(data.user);
        setToken(savedToken);
      } else {
        // Token invalid or expired
        localStorage.removeItem('lomisco_token');
        sessionStorage.removeItem('lomisco_token');
        setUser(null);
        setToken(null);
      }
    } catch (err) {
      console.error('Session verification error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  // Login handler
  const login = async (username, password, shouldRemember) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, rememberMe: shouldRemember })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      // Store token according to Remember Me selection
      if (shouldRemember) {
        localStorage.setItem('lomisco_token', data.token);
        sessionStorage.removeItem('lomisco_token');
      } else {
        sessionStorage.setItem('lomisco_token', data.token);
        localStorage.removeItem('lomisco_token');
      }

      setUser(data.user);
      setToken(data.token);
      setRememberMe(shouldRemember);
      return data;
    } catch (err) {
      throw err;
    }
  };

  // Signup handler
  const signup = async (userData) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Signup failed. Please try again.');
      }

      if (userData.rememberMe) {
        localStorage.setItem('lomisco_token', data.token);
        sessionStorage.removeItem('lomisco_token');
      } else {
        sessionStorage.setItem('lomisco_token', data.token);
        localStorage.removeItem('lomisco_token');
      }

      setUser(data.user);
      setToken(data.token);
      setRememberMe(!!userData.rememberMe);
      return data;
    } catch (err) {
      throw err;
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      const currentToken = token || getStoredToken();
      if (currentToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${currentToken}` }
        });
      }
    } catch (err) {
      console.warn('Logout API failed, clearing local state', err);
    } finally {
      localStorage.removeItem('lomisco_token');
      sessionStorage.removeItem('lomisco_token');
      setUser(null);
      setToken(null);
    }
  };

  // Update user state helper
  const updateUser = (updatedData) => {
    setUser(prev => ({ ...prev, ...updatedData }));
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAuthenticated: !!user,
      rememberMe,
      login,
      signup,
      logout,
      updateUser,
      refreshSession: verifySession
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
