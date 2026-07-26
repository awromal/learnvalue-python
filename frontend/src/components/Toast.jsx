import React from 'react';
import { useAuth } from '../context/AuthContext';

export function Toast() {
  const { toast } = useAuth();
  if (!toast) return null;

  const icon = toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️';

  return (
    <div class="toast-container">
      <div className={`toast toast-${toast.type}`}>
        <span>{icon}</span> <span>{toast.message}</span>
      </div>
    </div>
  );
}
