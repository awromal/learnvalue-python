import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiGet, apiPost, apiPatch, getFileName } from '../services/api';

export function ResourceForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user: me, showToast } = useAuth();

  const [resourceType, setResourceType] = useState('note');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [fileUpload, setFileUpload] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);

  const [existingResource, setExistingResource] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  useEffect(() => {
    if (isEdit) {
      apiGet(`/resources/${id}/`)
        .then((resData) => {
          if (!me || !resData.uploaded_by || me.id !== resData.uploaded_by.id) {
            showToast('You can only edit your own resources.', 'error');
            navigate(`/resource/${id}`);
            return;
          }
          setExistingResource(resData);
          setResourceType(resData.resource_type);
          setTitle(resData.title);
          setDescription(resData.description || '');
          setSubjectName(resData.subject?.name || '');
          setNoteContent(resData.note_content || '');
          setYoutubeUrl(resData.youtube_url || '');
          setExternalUrl(resData.external_url || '');
        })
        .catch(() => {
          showToast('Resource not found.', 'error');
          navigate('/');
        })
        .finally(() => setFetching(false));
    }
  }, [id, isEdit]);

  if (fetching) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData();
    formData.append('resource_type', resourceType);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('subject_name', subjectName);

    if (resourceType === 'note' || resourceType === 'assignment') {
      formData.append('note_content', noteContent);
    }
    if (resourceType === 'youtube') formData.append('youtube_url', youtubeUrl);
    if (resourceType === 'link') formData.append('external_url', externalUrl);

    if ((resourceType === 'file' || resourceType === 'assignment') && fileUpload) {
      formData.append('file_upload', fileUpload);
    }
    if (thumbnail) {
      formData.append('thumbnail', thumbnail);
    }

    try {
      let result;
      if (isEdit) {
        result = await apiPatch(`/resources/${id}/`, formData);
        showToast('Resource updated! ✅', 'success');
      } else {
        result = await apiPost('/resources/', formData);
        showToast('🎉 Resource published successfully!', 'success');
      }
      navigate(`/resource/${result.id}`);
    } catch (err) {
      if (err.data && typeof err.data === 'object') {
        const msgs = Object.entries(err.data)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join(', ');
        setError(msgs);
      } else {
        setError('Failed to save resource. Please check your input.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="form-page page-enter">
      <div className="page-header" style={{ padding: '1.5rem 0', margin: 0, maxWidth: '100%' }}>
        <Link to="/" className="btn btn-ghost btn-sm">← Back</Link>
        {isEdit && (
          <span style={{ color: 'var(--text3)', fontSize: '.88rem' }}>
            Editing: {existingResource?.title}
          </span>
        )}
      </div>

      <div className="form-card">
        <h1 className="form-title">{isEdit ? 'Edit' : 'Add New'} Resource</h1>

        {error && <div className="form-errors">{error}</div>}

        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div className="form-group">
            <label htmlFor="resourceType">Resource Type *</label>
            <select
              id="resourceType"
              className="form-input"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              required
            >
              <option value="note">📝 Note / Document</option>
              <option value="assignment">📑 Assignment / Homework</option>
              <option value="youtube">▶️ YouTube Video</option>
              <option value="file">📎 File Upload</option>
              <option value="link">🔗 External Link</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              type="text"
              id="title"
              className="form-input"
              placeholder="Resource title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              className="form-input"
              rows="3"
              placeholder="Brief description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            ></textarea>
          </div>

          {/* Manual Subject Input */}
          <div className="form-group">
            <label htmlFor="subjectName">Subject Name</label>
            <input
              type="text"
              id="subjectName"
              className="form-input"
              placeholder="Type subject name (e.g. Data Structures, MCA 2026, Physics, Chemistry...)"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
            />
          </div>

          {/* Conditional Fields */}
          {(resourceType === 'note' || resourceType === 'assignment') && (
            <div className="conditional-fields">
              <div className="form-group">
                <label>{resourceType === 'assignment' ? '📑 Assignment Details / Instructions' : '📝 Note Content'}</label>
                <textarea
                  className="form-input"
                  rows="8"
                  placeholder={resourceType === 'assignment' ? 'Write assignment details, deadlines, or instructions...' : 'Write your notes here...'}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                ></textarea>
              </div>
            </div>
          )}

          {resourceType === 'youtube' && (
            <div className="conditional-fields">
              <div className="form-group">
                <label>▶️ YouTube URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                />
              </div>
            </div>
          )}

          {(resourceType === 'file' || resourceType === 'assignment') && (
            <div className="conditional-fields" style={{ marginTop: '.75rem' }}>
              <div className="form-group">
                <label>{resourceType === 'assignment' ? '📑 Attach Assignment File (PDF, DOCX, etc. - Optional)' : '📎 Upload File'}</label>
                <input
                  type="file"
                  className="form-input"
                  onChange={(e) => setFileUpload(e.target.files[0])}
                />
                {existingResource?.file_upload && (
                  <div style={{ fontSize: '.82rem', color: 'var(--text3)', marginTop: '.3rem' }}>
                    Current: {getFileName(existingResource.file_upload)}
                  </div>
                )}
              </div>
            </div>
          )}

          {resourceType === 'link' && (
            <div className="conditional-fields">
              <div className="form-group">
                <label>🔗 External URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://example.com"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label>Thumbnail (optional)</label>
            <input
              type="file"
              className="form-input"
              accept="image/*"
              onChange={(e) => setThumbnail(e.target.files[0])}
            />
            {existingResource?.thumbnail && (
              <div style={{ fontSize: '.82rem', color: 'var(--text3)', marginTop: '.3rem' }}>
                Current thumbnail uploaded
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              💾 {isEdit ? 'Update' : 'Publish'} Resource
            </button>
            <Link to="/" className="btn btn-ghost btn-lg">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
