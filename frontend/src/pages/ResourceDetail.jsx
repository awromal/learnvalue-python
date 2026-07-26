import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  apiGet,
  apiPost,
  apiDelete,
  getMediaUrl,
  formatDateLong,
  timeAgo,
  getFileName,
  typeLabel,
} from '../services/api';

export function ResourceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: me, showToast, bookmarks, toggleBookmark, studiedItems, toggleStudied } = useAuth();

  const [resource, setResource] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const resId = parseInt(id, 10);
  const isBookmarked = bookmarks.includes(resId);
  const isStudied = studiedItems.includes(resId);

  useEffect(() => {
    setLoading(true);
    Promise.all([apiGet(`/resources/${id}/`), apiGet(`/resources/${id}/comments/`)])
      .then(([resData, comData]) => {
        setResource(resData);
        setComments(comData);
      })
      .catch((err) => {
        console.error(err);
        showToast('Resource not found.', 'error');
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading || !resource) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
      </div>
    );
  }

  const isTeacherAuthor = resource.uploaded_by?.role === 'teacher';
  const isStudentAuthor = resource.uploaded_by?.role === 'student';
  const isMeTeacher = me?.role === 'teacher';
  const isOwner = me && resource.uploaded_by && me.id === resource.uploaded_by.id;
  const canSeeVerification = isMeTeacher || isOwner;

  const uploaderName = resource.uploaded_by
    ? (`${resource.uploaded_by.first_name} ${resource.uploaded_by.last_name}`.trim() || resource.uploaded_by.username)
    : 'Unknown';

  const handleLike = async () => {
    try {
      const data = await apiPost(`/resources/${id}/like/`, {});
      setResource({
        ...resource,
        user_liked: data.liked,
        like_count: data.count,
      });
    } catch {
      showToast('Failed to toggle like.', 'error');
    }
  };

  const handleToggleVerify = async () => {
    try {
      const data = await apiPost(`/resources/${id}/verify/`, {});
      setResource({
        ...resource,
        is_teacher_verified: data.is_teacher_verified,
        verified_by: data.verified_by,
      });
      showToast(
        data.is_teacher_verified
          ? 'Assignment Verified by Teacher! 🎓'
          : 'Assignment verification removed.',
        'success'
      );
    } catch {
      showToast('Failed to verify assignment.', 'error');
    }
  };

  const handleDeleteResource = async () => {
    if (!window.confirm('Are you sure you want to delete this resource?')) return;
    try {
      await apiDelete(`/resources/${id}/`);
      showToast('Resource deleted.', 'success');
      navigate('/');
    } catch {
      showToast('Failed to delete resource.', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmittingComment(true);
    try {
      const newComment = await apiPost(`/resources/${id}/comments/`, { content: commentText });
      setComments([...comments, newComment]);
      setCommentText('');
      showToast('Comment added! 💬', 'success');
    } catch {
      showToast('Failed to post comment.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await apiDelete(`/comments/${commentId}/`);
      setComments(comments.filter((c) => c.id !== commentId));
      showToast('Comment deleted.', 'success');
    } catch {
      showToast('Failed to delete comment.', 'error');
    }
  };

  return (
    <div className="detail-page page-enter">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" className="btn btn-ghost btn-sm">
          ← Back to Explore
        </Link>
      </div>

      <div className="detail-header">
        <div className="detail-type" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
          <span>{resource.type_icon} {typeLabel(resource.resource_type)}</span>
          {resource.subject && <span>· {resource.subject.icon} {resource.subject.name}</span>}
          
          {isTeacherAuthor ? (
            <span
              className="tag"
              style={{
                background: 'var(--green-bg)',
                color: 'var(--green-dark)',
                borderColor: 'var(--border)',
                fontWeight: 800,
              }}
            >
              🎓 Educator Course Content
            </span>
          ) : (resource.is_teacher_verified && canSeeVerification) ? (
            <span
              className="tag"
              style={{
                background: 'var(--green-bg)',
                color: 'var(--green-dark)',
                borderColor: 'var(--border)',
                fontWeight: 800,
              }}
            >
              ✅ Verified by Teacher {resource.verified_by ? `(${resource.verified_by.first_name || resource.verified_by.username})` : ''}
            </span>
          ) : (
            <span className="tag">📚 Student Submission</span>
          )}
        </div>

        <h1 className="detail-title">{resource.title}</h1>

        <div className="detail-meta">
          <span>
            By <Link to={`/profile/${resource.uploaded_by?.username}`}>{uploaderName}</Link>{' '}
            <span className="tag">{resource.uploaded_by?.role || ''}</span>
          </span>
          <span>📅 {formatDateLong(resource.created_at)}</span>

          <button
            className={`like-btn ${resource.user_liked ? 'liked' : ''}`}
            onClick={handleLike}
          >
            ❤️ <span>{resource.like_count || 0}</span> Likes
          </button>

          {/* Teacher Verification Action Button for Teachers */}
          {isMeTeacher && isStudentAuthor && (
            <button
              className={`btn ${resource.is_teacher_verified ? 'btn-secondary' : 'btn-teacher'} btn-sm`}
              onClick={handleToggleVerify}
              style={resource.is_teacher_verified ? { background: 'var(--green-bg)', color: 'var(--green-dark)' } : {}}
            >
              {resource.is_teacher_verified ? '✅ Teacher Verified' : '🎓 Verify Assignment'}
            </button>
          )}

          {/* Student Bookmark button */}
          <button
            className={`btn ${isBookmarked ? 'btn-secondary' : 'btn-ghost'} btn-sm`}
            onClick={() => toggleBookmark(resId)}
          >
            {isBookmarked ? '⭐ Saved' : '☆ Save Bookmark'}
          </button>

          {/* Student-only Mark as Studied button */}
          {me?.role === 'student' && (
            <button
              className={`btn ${isStudied ? 'btn-secondary' : 'btn-ghost'} btn-sm`}
              onClick={() => toggleStudied(resId)}
              style={isStudied ? { background: 'var(--green-bg)', color: 'var(--green-dark)' } : {}}
            >
              {isStudied ? '✅ Studied' : '☑️ Mark as Studied'}
            </button>
          )}

          {isOwner && (
            <>
              <Link to={`/resource/${id}/edit`} className="btn btn-secondary btn-sm">
                ✏️ Edit
              </Link>
              <button className="btn btn-danger btn-sm" onClick={handleDeleteResource}>
                🗑 Delete
              </button>
            </>
          )}
        </div>
      </div>

      <div className="detail-body">
        {resource.description && (
          <>
            <p className="detail-description">{resource.description}</p>
            <hr className="divider" />
          </>
        )}

        {resource.resource_type === 'youtube' && resource.youtube_embed_url && (
          <>
            <div className="iframe-wrap">
              <iframe
                src={resource.youtube_embed_url}
                allowFullScreen
                loading="lazy"
                title={resource.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
              ></iframe>
            </div>
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <a
                href={resource.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                ▶️ Watch on YouTube ↗
              </a>
            </div>
          </>
        )}

        {(resource.resource_type === 'note' || resource.resource_type === 'assignment') && resource.note_content && (
          <div className="note-content" style={{ marginBottom: resource.file_upload ? '1.25rem' : '0' }}>
            {resource.note_content}
          </div>
        )}

        {(resource.resource_type === 'file' || resource.resource_type === 'assignment') && resource.file_upload && (
          <div className="file-download-box">
            <div className="file-icon">{resource.resource_type === 'assignment' ? '📑' : '📎'}</div>
            <div>
              <div style={{ fontWeight: 700, marginBottom: '.25rem' }}>
                {getFileName(resource.file_upload)}
              </div>
              <a
                href={getMediaUrl(resource.file_upload)}
                download
                className="btn btn-primary btn-sm"
              >
                ⬇️ Download Attachment
              </a>
            </div>
          </div>
        )}

        {resource.resource_type === 'link' && resource.external_url && (
          <div className="external-link-box">
            <div style={{ fontSize: '1.75rem' }}>🔗</div>
            <div>
              <div style={{ fontWeight: 700, marginBottom: '.25rem' }}>External Resource</div>
              <a
                href={resource.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                Open Link ↗
              </a>
              <div style={{ fontSize: '.8rem', color: 'var(--text3)', marginTop: '.5rem' }}>
                {resource.external_url}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Comments Section */}
      <div className="comments-section">
        <div className="comments-title">💬 Comments & Discussion ({comments.length})</div>

        <div id="comments-list">
          {comments.length > 0 ? (
            comments.map((c) => {
              const authorName = c.author
                ? (`${c.author.first_name} ${c.author.last_name}`.trim() || c.author.username)
                : 'Unknown';
              const initial = c.author?.first_name?.[0]?.toUpperCase() || '?';
              const avatarUrl = c.author?.avatar ? getMediaUrl(c.author.avatar) : '';
              const isOwnComment = me && c.author && me.id === c.author.id;
              const isCommenterTeacher = c.author?.role === 'teacher';

              return (
                <div key={c.id} className="comment">
                  <div className={`comment-avatar ${isCommenterTeacher ? 'teacher' : ''}`}>
                    {avatarUrl ? <img src={avatarUrl} alt="" /> : initial}
                  </div>
                  <div className="comment-body">
                    <div className="comment-header">
                      <Link
                        to={`/profile/${c.author?.username}`}
                        className="comment-author"
                        style={{ color: 'var(--text)' }}
                      >
                        {authorName}
                      </Link>
                      {isCommenterTeacher ? (
                        <span className="badge-role badge-teacher">
                          🎓 Teacher
                        </span>
                      ) : (
                        <span className="badge-role badge-student">Student</span>
                      )}
                      <span className="comment-date">{timeAgo(c.created_at)}</span>
                      {isOwnComment && (
                        <button
                          className="comment-delete-btn"
                          onClick={() => handleDeleteComment(c.id)}
                        >
                          ✕ Delete
                        </button>
                      )}
                    </div>
                    <div className="comment-text">{c.content}</div>
                  </div>
                </div>
              );
            })
          ) : (
            <p style={{ color: 'var(--text3)', fontSize: '.9rem' }}>
              No comments yet. Be the first to comment!
            </p>
          )}
        </div>

        <div className="comment-form">
          <form onSubmit={handleAddComment}>
            <textarea
              className="form-input"
              rows="3"
              placeholder={me?.role === 'teacher' ? 'Write teacher feedback or instructions...' : 'Ask a doubt or post a comment...'}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              required
            ></textarea>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ marginTop: '.75rem' }}
              disabled={submittingComment}
            >
              Post Comment
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
