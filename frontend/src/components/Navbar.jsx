import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMediaUrl } from '../services/api';

export function Navbar() {
  const { user, logout, bookmarks } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const isTeacher = user.role === 'teacher';
  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || user.username?.[0]?.toUpperCase() || '?';
  const avatarUrl = user.avatar ? getMediaUrl(user.avatar) : '';

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link to="/" className="nav-logo">
          📚 <span>Learn</span>Vault
        </Link>

        {/* Panel Identity Badge */}
        {isTeacher ? (
          <span
            className="badge-role badge-teacher"
            style={{
              padding: '4px 12px',
              fontSize: '.82rem',
              fontWeight: 800,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            🎓 TEACHER PANEL
          </span>
        ) : (
          <span
            className="badge-role badge-student"
            style={{
              padding: '4px 12px',
              fontSize: '.82rem',
              fontWeight: 800,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            📚 STUDENT PANEL
          </span>
        )}
      </div>

      <div className="nav-links">
        <Link to="/">
          <span className="nav-link-text">Explore</span>
        </Link>

        {/* Student-specific shortcut */}
        {!isTeacher && (
          <Link to="/?filter=bookmarks" style={{ display: 'flex', alignItems: 'center', gap: '.3rem' }}>
            <span>⭐ Bookmarks</span>
            {bookmarks.length > 0 && (
              <span className="tag" style={{ padding: '1px 6px', fontSize: '.7rem' }}>
                {bookmarks.length}
              </span>
            )}
          </Link>
        )}

        {/* Role-styled Add button */}
        <Link to="/resource/new" className={isTeacher ? 'btn btn-teacher btn-sm' : 'btn btn-primary btn-sm'}>
          {isTeacher ? '🎓 + Publish Material' : '📁 + Add Resource'}
        </Link>

        <div
          className={`nav-avatar ${isTeacher ? 'teacher' : ''}`}
          onClick={() => navigate('/profile')}
          title={`${user.first_name || user.username} (${isTeacher ? 'Teacher' : 'Student'})`}
        >
          {avatarUrl ? <img src={avatarUrl} alt="" /> : initials}
        </div>

        <button onClick={logout} style={{ color: 'var(--text3)', fontSize: '.85rem' }}>
          Logout
        </button>
      </div>
    </nav>
  );
}
