import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiGet, getMediaUrl, formatDate, typeLabel } from '../services/api';

export function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user: me, bookmarks, toggleBookmark, studiedItems } = useAuth();

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const typeFilter = searchParams.get('type') || '';
  const roleFilter = searchParams.get('role') || '';
  const isBookmarksOnly = searchParams.get('filter') === 'bookmarks';

  const [searchInput, setSearchInput] = useState(q);
  const [selectedType, setSelectedType] = useState(typeFilter);

  const navigate = useNavigate();
  const isTeacher = me?.role === 'teacher';

  useEffect(() => {
    let apiPath = '/resources/?';
    if (q) apiPath += `q=${encodeURIComponent(q)}&`;
    if (typeFilter) apiPath += `type=${encodeURIComponent(typeFilter)}&`;

    setLoading(true);
    apiGet(apiPath)
      .then((resData) => {
        setResources(resData);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [q, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = {};
    if (searchInput) params.q = searchInput;
    if (selectedType) params.type = selectedType;
    setSearchParams(params);
  };

  const updateFilters = (newParams) => {
    const params = {
      ...(q ? { q } : {}),
      ...(typeFilter ? { type: typeFilter } : {}),
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(isBookmarksOnly ? { filter: 'bookmarks' } : {}),
      ...newParams,
    };
    Object.keys(params).forEach((k) => {
      if (!params[k]) delete params[k];
    });
    setSearchParams(params);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSelectedType('');
    setSearchParams({});
  };

  let displayedResources = resources;

  // Student Assignment Privacy Filter:
  // Students only see their own submitted assignments (not other students' assignments).
  if (me?.role === 'student') {
    displayedResources = displayedResources.filter((r) => {
      if (r.resource_type === 'assignment' && r.uploaded_by?.role === 'student') {
        return r.uploaded_by?.id === me.id;
      }
      return true;
    });
  }

  if (roleFilter === 'teacher') {
    displayedResources = displayedResources.filter(
      (r) => r.uploaded_by?.role === 'teacher' || (r.is_teacher_verified && (isTeacher || me?.id === r.uploaded_by?.id))
    );
  } else if (roleFilter === 'student') {
    displayedResources = displayedResources.filter(
      (r) => r.uploaded_by?.role === 'student'
    );
  }

  if (isBookmarksOnly) {
    displayedResources = displayedResources.filter((r) =>
      bookmarks.includes(r.id)
    );
  }

  const isFiltering = q || typeFilter || roleFilter || isBookmarksOnly;

  return (
    <div className="page-enter">
      <div className="hero">
        <div className="hero-inner">
          <div style={{ marginBottom: '.75rem' }}>
            {isTeacher ? (
              <span className="badge-role badge-teacher" style={{ padding: '4px 14px', fontSize: '.85rem' }}>
                🎓 TEACHER PORTAL
              </span>
            ) : (
              <span className="badge-role badge-student" style={{ padding: '4px 14px', fontSize: '.85rem' }}>
                📚 STUDENT HUB
              </span>
            )}
          </div>

          <h1>Your knowledge hub,<br /><em>all in one place</em></h1>
          <p>
            {isTeacher
              ? 'Publish course materials, verify student assignments, and share notes.'
              : 'Explore notes, submit assignments, and study materials from verified teachers.'}
          </p>

          <form onSubmit={handleSearchSubmit} className="search-bar">
            <div className="search-input-wrap">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search title, subject, topic, author…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="note">📝 Notes</option>
              <option value="assignment">📑 Assignments</option>
              <option value="youtube">▶️ YouTube Videos</option>
              <option value="file">📎 Files</option>
              <option value="link">🔗 Links</option>
            </select>
            <button type="submit" className="btn-search">Search</button>
          </form>
        </div>
      </div>

      <div className="page-body">
        {/* Sidebar */}
        <aside className="sidebar">
          {/* Role Filter Section */}
          <div className="sidebar-card">
            <div className="sidebar-title">🎓 Content Filter</div>
            <div className="type-chips">
              <button
                className={`type-chip ${!roleFilter && !isBookmarksOnly ? 'active' : ''}`}
                onClick={() => updateFilters({ role: '', filter: '' })}
              >
                🌐 All Content
              </button>
              <button
                className={`type-chip ${roleFilter === 'teacher' ? 'active' : ''}`}
                onClick={() => updateFilters({ role: 'teacher', filter: '' })}
              >
                🎓 Teacher Verified
              </button>
              <button
                className={`type-chip ${roleFilter === 'student' ? 'active' : ''}`}
                onClick={() => updateFilters({ role: 'student', filter: '' })}
              >
                📚 Student Shared
              </button>
              <button
                className={`type-chip ${isBookmarksOnly ? 'active' : ''}`}
                onClick={() => updateFilters({ filter: 'bookmarks', role: '' })}
              >
                ⭐ Saved Bookmarks ({bookmarks.length})
              </button>
            </div>
          </div>

          <div className="sidebar-card">
            <div className="sidebar-title">🗂️ Resource Types</div>
            <div className="type-chips">
              <button
                className={`type-chip ${!typeFilter ? 'active' : ''}`}
                onClick={() => updateFilters({ type: '' })}
              >
                📋 All Types
              </button>
              <button
                className={`type-chip ${typeFilter === 'note' ? 'active' : ''}`}
                onClick={() => updateFilters({ type: 'note' })}
              >
                📝 Notes
              </button>
              <button
                className={`type-chip ${typeFilter === 'assignment' ? 'active' : ''}`}
                onClick={() => updateFilters({ type: 'assignment' })}
              >
                📑 Assignments
              </button>
              <button
                className={`type-chip ${typeFilter === 'youtube' ? 'active' : ''}`}
                onClick={() => updateFilters({ type: 'youtube' })}
              >
                ▶️ YouTube Videos
              </button>
              <button
                className={`type-chip ${typeFilter === 'file' ? 'active' : ''}`}
                onClick={() => updateFilters({ type: 'file' })}
              >
                📎 Files
              </button>
              <button
                className={`type-chip ${typeFilter === 'link' ? 'active' : ''}`}
                onClick={() => updateFilters({ type: 'link' })}
              >
                🔗 Links
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main>
          {isFiltering ? (
            <div className="section-head">
              <h2>
                {isBookmarksOnly
                  ? '⭐ My Saved Bookmarks'
                  : roleFilter === 'teacher'
                  ? '🎓 Teacher-Verified Content'
                  : roleFilter === 'student'
                  ? '📚 Student-Shared Content'
                  : q
                  ? `Results for "${q}"`
                  : 'Filtered Resources'}
                <span className="tag" style={{ marginLeft: '.5rem' }}>
                  {displayedResources.length}
                </span>
              </h2>
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
                ✕ Clear
              </button>
            </div>
          ) : (
            <div className="section-head">
              <h2>All Resources</h2>
              <Link to="/resource/new" className={isTeacher ? 'btn btn-teacher btn-sm' : 'btn btn-primary btn-sm'}>
                {isTeacher ? '🎓 + Publish Material' : '📁 + Add Resource'}
              </Link>
            </div>
          )}

          {loading ? (
            <div className="spinner-wrap">
              <div className="spinner"></div>
            </div>
          ) : displayedResources.length > 0 ? (
            <div className="resource-grid">
              {displayedResources.map((r) => (
                <ResourceCard
                  key={r.id}
                  resource={r}
                  currentUser={me}
                  isBookmarked={bookmarks.includes(r.id)}
                  isStudied={studiedItems.includes(r.id)}
                  onToggleBookmark={(e) => {
                    e.stopPropagation();
                    toggleBookmark(r.id);
                  }}
                  onClick={() => navigate(`/resource/${r.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">{isBookmarksOnly ? '⭐' : '🔍'}</div>
              <h3>{isBookmarksOnly ? 'No bookmarked resources yet' : 'No resources found'}</h3>
              <p>
                {isBookmarksOnly
                  ? 'Click the ⭐ icon on any resource card to save it to your bookmarks!'
                  : 'Try different filters or add the first one!'}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ResourceCard({ resource: r, currentUser, isBookmarked, isStudied, onToggleBookmark, onClick }) {
  const isTeacherAuthor = r.uploaded_by?.role === 'teacher';
  const uploaderName = r.uploaded_by
    ? (`${r.uploaded_by.first_name} ${r.uploaded_by.last_name}`.trim() || r.uploaded_by.username)
    : 'Unknown';
  const uploaderInitial = r.uploaded_by?.first_name?.[0]?.toUpperCase() || '?';
  const thumbUrl = r.youtube_thumbnail || (r.thumbnail ? getMediaUrl(r.thumbnail) : '');

  // Verification is private: only visible to Teachers or the student who submitted it!
  const isMeTeacher = currentUser?.role === 'teacher';
  const isOwner = currentUser && r.uploaded_by && currentUser.id === r.uploaded_by.id;
  const canSeeVerification = (isMeTeacher || isOwner) && r.is_teacher_verified;

  return (
    <div className={`card ${isTeacherAuthor || canSeeVerification ? 'card-teacher' : 'card-student'}`} onClick={onClick}>
      <div className="card-thumb">
        {thumbUrl ? (
          <img src={thumbUrl} alt="" loading="lazy" />
        ) : (
          <div className="card-thumb-placeholder">{r.type_icon}</div>
        )}
        <span className="card-type-badge">{typeLabel(r.resource_type)}</span>
        
        {/* Bookmark star button on card corner */}
        <button
          onClick={onToggleBookmark}
          title={isBookmarked ? 'Remove Bookmark' : 'Save Bookmark'}
          style={{
            position: 'absolute',
            top: '.6rem',
            right: '.6rem',
            background: isBookmarked ? 'var(--yellow-bg)' : '#ffffff',
            border: '2px solid var(--border)',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)',
            fontSize: '1rem',
          }}
        >
          {isBookmarked ? '⭐' : '☆'}
        </button>
      </div>

      <div className="card-body">
        {r.subject && (
          <div className="card-subject">
            {r.subject.icon} {r.subject.name}
          </div>
        )}
        <div className="card-title">
          {r.title}
          {isStudied && <span style={{ marginLeft: '.4rem', fontSize: '.85rem' }} title="Studied">✅</span>}
        </div>
        {r.description && <div className="card-desc">{r.description}</div>}

        <div className="card-footer">
          <div className="card-author">
            <div className={`card-author-avatar ${isTeacherAuthor ? 'teacher' : ''}`}>{uploaderInitial}</div>
            <span style={{ fontWeight: 700 }}>{uploaderName}</span>
            {isTeacherAuthor ? (
              <span className="badge-role badge-teacher">
                🎓 Educator
              </span>
            ) : canSeeVerification ? (
              <span className="badge-role badge-teacher">
                ✅ Verified by Teacher
              </span>
            ) : (
              <span className="badge-role badge-student">
                📚 Student
              </span>
            )}
          </div>
          <div className="card-meta">
            ❤️ {r.like_count || 0}
            <span>{formatDate(r.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
