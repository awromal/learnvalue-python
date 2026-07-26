import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  apiGet,
  apiPatch,
  getMediaUrl,
  formatDate,
  typeLabel,
} from '../services/api';

export function Profile() {
  const { username } = useParams();
  const isOwnProfile = !username;
  const { user: me, updateUser, showToast, bookmarks, toggleBookmark, studiedItems } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [userResources, setUserResources] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    let fetchUserPromise;
    if (isOwnProfile) {
      fetchUserPromise = apiGet('/me/').then((u) => {
        updateUser(u);
        return u;
      });
    } else {
      fetchUserPromise = apiGet(`/users/${username}/`);
    }

    fetchUserPromise
      .then((userObj) => {
        setProfileUser(userObj);
        return apiGet(`/resources/?user=${userObj.username}`);
      })
      .then(setUserResources)
      .catch((err) => {
        console.error(err);
        showToast('User profile not found.', 'error');
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [username, isOwnProfile]);

  if (loading || !profileUser) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
      </div>
    );
  }

  const isTeacher = profileUser.role === 'teacher';
  const fullName = `${profileUser.first_name} ${profileUser.last_name}`.trim() || profileUser.username;
  const initials = `${profileUser.first_name?.[0] || ''}${profileUser.last_name?.[0] || ''}`.toUpperCase() || '?';
  const avatarUrl = profileUser.avatar ? getMediaUrl(profileUser.avatar) : '';
  const showEditBtn = me && me.id === profileUser.id;

  return (
    <div className="profile-page page-enter">
      {/* Visual Distinction: teacher-profile vs student-profile class */}
      <div className={`profile-header ${isTeacher ? 'teacher-profile' : 'student-profile'}`}>
        <div className={`profile-avatar ${isTeacher ? 'teacher' : ''}`}>
          {avatarUrl ? <img src={avatarUrl} alt="" /> : initials}
        </div>
        <div style={{ flex: 1 }}>
          <div className="profile-name">{fullName}</div>
          <div>
            <span className={`profile-role ${isTeacher ? 'teacher' : ''}`}>
              {isTeacher ? '🎓 Verified Educator' : '📚 Student Scholar'}
            </span>
          </div>
          {profileUser.bio && <div className="profile-bio">{profileUser.bio}</div>}
          <div className="stats-row">
            <div className="stat">
              <div className="stat-num">{profileUser.resources_count || userResources.length}</div>
              <div className="stat-label">Resources Published</div>
            </div>
            <div className="stat">
              <div className="stat-num">{profileUser.likes_given_count || 0}</div>
              <div className="stat-label">Likes Appreciated</div>
            </div>
          </div>
        </div>
        {showEditBtn && (
          <Link to="/profile/edit" className="btn btn-secondary">
            ✏️ Edit Profile
          </Link>
        )}
      </div>

      <div className="section-head">
        <h2>
          {isTeacher ? '🎓 Courses & Materials by ' : '📚 Shared Resources by '}
          {profileUser.first_name || profileUser.username}
        </h2>
        {showEditBtn && (
          <Link to="/resource/new" className="btn btn-primary btn-sm">
            {isTeacher ? '🎓 + Publish Material' : '📁 + Add Resource'}
          </Link>
        )}
      </div>

      {userResources.length > 0 ? (
        <div className="resource-grid">
          {userResources.map((r) => (
            <div
              key={r.id}
              className={`card ${isTeacher ? 'card-teacher' : 'card-student'}`}
              onClick={() => navigate(`/resource/${r.id}`)}
            >
              <div className="card-thumb">
                {r.youtube_thumbnail || r.thumbnail ? (
                  <img
                    src={r.youtube_thumbnail || getMediaUrl(r.thumbnail)}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="card-thumb-placeholder">{r.type_icon}</div>
                )}
                <span className="card-type-badge">{typeLabel(r.resource_type)}</span>
              </div>
              <div className="card-body">
                {r.subject && (
                  <div className="card-subject">
                    {r.subject.icon} {r.subject.name}
                  </div>
                )}
                <div className="card-title">
                  {r.title}
                  {studiedItems.includes(r.id) && <span style={{ marginLeft: '.4rem', fontSize: '.85rem' }}>✅</span>}
                </div>
                {r.description && <div className="card-desc">{r.description}</div>}
                <div className="card-footer">
                  <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>
                    {formatDate(r.created_at)}
                  </span>
                  <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>
                    ❤️ {r.like_count || 0}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No resources yet</h3>
          {showEditBtn && (
            <Link to="/resource/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              {isTeacher ? 'Publish your first course material' : 'Share your first resource'}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export function ProfileEdit() {
  const { user, updateUser, showToast } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData();
    formData.append('first_name', firstName);
    formData.append('last_name', lastName);
    formData.append('email', email);
    formData.append('bio', bio);
    if (avatar) formData.append('avatar', avatar);

    try {
      const updated = await apiPatch('/me/', formData);
      updateUser(updated);
      showToast('Profile updated! ✅', 'success');
      navigate('/profile');
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        const msgs = Object.entries(err.data)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join(', ');
        setError(msgs);
      } else {
        setError('Failed to update profile.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="form-page page-enter" style={{ maxWidth: '560px' }}>
      <div className="form-card">
        <h1 className="form-title">✏️ Edit Profile</h1>

        {error && <div className="form-errors">{error}</div>}

        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                className="form-input"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                className="form-input"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bio">Bio</label>
            <textarea
              id="bio"
              className="form-input"
              rows="4"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            ></textarea>
          </div>
          <div className="form-group">
            <label htmlFor="avatar">Avatar Photo</label>
            <input
              type="file"
              id="avatar"
              className="form-input"
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files[0])}
            />
            {user?.avatar && (
              <div style={{ fontSize: '.82rem', color: 'var(--text3)', marginTop: '.3rem' }}>
                Current avatar uploaded
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '.75rem', marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              Save Changes
            </button>
            <Link to="/profile" className="btn btn-ghost">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
