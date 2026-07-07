import { useEffect, useState } from 'react';
import { api, ApiError, type Comment } from '../api';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CommentsPanel({ ticketId }: { ticketId: string }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setComments(await api.listComments(ticketId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load comments.');
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  async function post() {
    const trimmed = body.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await api.addComment(ticketId, trimmed);
      setBody('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not post comment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="card comments">
      <div className="comments-head">
        <h2>Comments</h2>
        {comments && <span className="mono muted">{comments.length}</span>}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {comments === null && !error && (
        <p className="muted" style={{ fontSize: 14 }}>Loading…</p>
      )}

      {comments && comments.length === 0 && (
        <p className="muted" style={{ fontSize: 14 }}>
          No comments yet. Start the discussion.
        </p>
      )}

      {comments && comments.length > 0 && (
        <div className="comment-list">
          {comments.map((c) => (
            <div className="comment" key={c.id}>
              <div className="comment-top">
                <span className="comment-author">{c.authorEmail ?? 'unknown'}</span>
                <span className="mono muted comment-time">{formatTime(c.createdAt)}</span>
              </div>
              <div className="comment-body">{c.body}</div>
            </div>
          ))}
        </div>
      )}

      <div className="field comment-add">
        <label htmlFor="comment-body">Add comment</label>
        <textarea
          id="comment-body"
          className="input textarea"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a comment…"
          rows={3}
        />
      </div>
      <button
        className="btn btn-primary btn-auto comment-post"
        onClick={post}
        disabled={busy || !body.trim()}
      >
        {busy ? 'Posting…' : 'Post comment'}
      </button>
    </aside>
  );
}
