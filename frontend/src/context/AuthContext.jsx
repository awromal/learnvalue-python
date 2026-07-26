import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthToken, apiPost } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(AuthToken.getUser());
  const [toast, setToast] = useState(null);

  // Local storage bookmarks & studied items per user
  const [bookmarks, setBookmarks] = useState(() => {
    const saved = localStorage.getItem(`bookmarks_${user?.id || 'guest'}`);
    return saved ? JSON.parse(saved) : [];
  });

  const [studiedItems, setStudiedItems] = useState(() => {
    const saved = localStorage.getItem(`studied_${user?.id || 'guest'}`);
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    if (user?.id) {
      const savedB = localStorage.getItem(`bookmarks_${user.id}`);
      setBookmarks(savedB ? JSON.parse(savedB) : []);
      const savedS = localStorage.getItem(`studied_${user.id}`);
      setStudiedItems(savedS ? JSON.parse(savedS) : []);
    }
  }, [user?.id]);

  const toggleBookmark = (resourceId) => {
    const next = bookmarks.includes(resourceId)
      ? bookmarks.filter((id) => id !== resourceId)
      : [...bookmarks, resourceId];
    setBookmarks(next);
    if (user?.id) {
      localStorage.setItem(`bookmarks_${user.id}`, JSON.stringify(next));
    }
    showToast(
      next.includes(resourceId) ? 'Saved to Bookmarks! ⭐' : 'Removed from Bookmarks.',
      'info'
    );
  };

  const toggleStudied = (resourceId) => {
    const next = studiedItems.includes(resourceId)
      ? studiedItems.filter((id) => id !== resourceId)
      : [...studiedItems, resourceId];
    setStudiedItems(next);
    if (user?.id) {
      localStorage.setItem(`studied_${user.id}`, JSON.stringify(next));
    }
    showToast(
      next.includes(resourceId) ? 'Marked as Studied! ✅' : 'Unmarked from Studied.',
      'success'
    );
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const login = (data) => {
    AuthToken.save(data.access, data.refresh, data.user);
    setUser(data.user);
  };

  const logout = async () => {
    const refresh = AuthToken.getRefresh();
    if (refresh) {
      try {
        await apiPost('/auth/logout/', { refresh });
      } catch {
        // ignore error on logout
      }
    }
    AuthToken.clear();
    setUser(null);
    showToast('Logged out.', 'info');
  };

  const updateUser = (updatedUser) => {
    AuthToken.save(AuthToken.getAccess(), AuthToken.getRefresh(), updatedUser);
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        updateUser,
        showToast,
        toast,
        bookmarks,
        toggleBookmark,
        studiedItems,
        toggleStudied,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
