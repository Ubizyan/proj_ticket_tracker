import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  api,
  ApiError,
  type Team,
  type Epic,
  type Ticket,
  type TicketType,
  type TicketState,
} from '../api';
import { TICKET_TYPES, TICKET_STATES, stateLabel, typeLabel } from '../labels';
import { Modal } from '../components/Modal';
import { CommentsPanel } from '../components/CommentsPanel';

function formatUtc(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const time = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  return `${date}, ${time} UTC`;
}

export function TicketDetailsPage({ mode }: { mode: 'new' | 'edit' }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [teams, setTeams] = useState<Team[]>([]);
  const [epics, setEpics] = useState<Epic[]>([]);
  const [ticket, setTicket] = useState<Ticket | null>(null);

  const [teamId, setTeamId] = useState('');
  const [type, setType] = useState<TicketType>('bug');
  const [state, setState] = useState<TicketState>('new');
  const [epicId, setEpicId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Load teams once, plus the ticket in edit mode.
  useEffect(() => {
    (async () => {
      try {
        const t = await api.listTeams();
        setTeams(t);
        if (mode === 'edit' && id) {
          const tk = await api.getTicket(id);
          setTicket(tk);
          setTeamId(tk.teamId);
          setType(tk.type);
          setState(tk.state);
          setEpicId(tk.epicId ?? '');
          setTitle(tk.title);
          setBody(tk.body);
        } else {
          const preset = searchParams.get('teamId') ?? (t[0]?.id ?? '');
          setTeamId(preset);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load ticket.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, mode]);

  // Reload epics whenever the team changes.
  useEffect(() => {
    if (!teamId) {
      setEpics([]);
      return;
    }
    api
      .listEpics(teamId)
      .then(setEpics)
      .catch(() => setEpics([]));
  }, [teamId]);

  function onTeamChange(next: string) {
    if (next !== teamId) {
      setTeamId(next);
      setEpicId(''); // epic must belong to the ticket's team
    }
  }

  async function save() {
    setSaveError(null);
    setSaved(false);
    if (!teamId) return setSaveError('A team is required.');
    if (!title.trim()) return setSaveError('Title must not be empty.');
    if (!body.trim()) return setSaveError('Body must not be empty.');

    setBusy(true);
    try {
      if (mode === 'new') {
        const created = await api.createTicket({
          teamId,
          type,
          title: title.trim(),
          body: body.trim(),
          epicId: epicId || null,
        });
        navigate(`/tickets/${created.id}`, { replace: true });
      } else if (id) {
        const updated = await api.updateTicket(id, {
          teamId,
          type,
          state,
          epicId: epicId || null,
          title: title.trim(),
          body: body.trim(),
        });
        setTicket(updated);
        setSaved(true);
      }
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save ticket.');
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!id) return;
    setBusy(true);
    try {
      await api.deleteTicket(id);
      navigate('/board', { replace: true });
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not delete ticket.');
      setBusy(false);
    }
  }

  if (loading) return <div className="loader">Loading…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <section>
      <a
        className="back-link"
        onClick={(e) => {
          e.preventDefault();
          navigate('/board');
        }}
        href="/board"
      >
        ← Back to board
      </a>

      <div className="ticket-head">
        <div>
          {mode === 'edit' && ticket && (
            <div className="mono muted ticket-meta">
              TCK-{ticket.id.slice(0, 8)} &nbsp;•&nbsp; Created by{' '}
              {ticket.createdByEmail ?? 'unknown'} &nbsp;•&nbsp; Created{' '}
              {formatUtc(ticket.createdAt)} &nbsp;•&nbsp; Modified{' '}
              {formatUtc(ticket.modifiedAt)}
            </div>
          )}
          <h1>{mode === 'new' ? 'New ticket' : title || 'Ticket'}</h1>
        </div>
        <div className="ticket-actions">
          {mode === 'edit' && (
            <button
              className="btn btn-ghost btn-auto"
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
            >
              Delete
            </button>
          )}
          <button className="btn btn-primary btn-auto" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : mode === 'new' ? 'Create ticket' : 'Save'}
          </button>
        </div>
      </div>

      {saveError && <div className="alert alert-error">{saveError}</div>}
      {saved && <div className="alert alert-ok">Saved.</div>}

      <div className={mode === 'edit' ? 'ticket-layout' : ''}>
      <div className="card ticket-form">
        <div className="form-row">
          <div className="field">
            <label htmlFor="tk-team">Team</label>
            <select
              id="tk-team"
              className="select"
              value={teamId}
              onChange={(e) => onTeamChange(e.target.value)}
            >
              {teams.length === 0 && <option value="">No teams</option>}
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tk-type">Type</label>
            <select
              id="tk-type"
              className="select"
              value={type}
              onChange={(e) => setType(e.target.value as TicketType)}
            >
              {TICKET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {typeLabel(t)}
                </option>
              ))}
            </select>
          </div>
          {mode === 'edit' && (
            <div className="field">
              <label htmlFor="tk-state">State</label>
              <select
                id="tk-state"
                className="select"
                value={state}
                onChange={(e) => setState(e.target.value as TicketState)}
              >
                {TICKET_STATES.map((s) => (
                  <option key={s} value={s}>
                    {stateLabel(s)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="tk-epic">Epic</label>
          <select
            id="tk-epic"
            className="select"
            value={epicId}
            onChange={(e) => setEpicId(e.target.value)}
          >
            <option value="">No epic</option>
            {epics.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.title}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="tk-title">Title</label>
          <input
            id="tk-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Payment fails for expired card"
          />
        </div>

        <div className="field">
          <label htmlFor="tk-body">Body</label>
          <textarea
            id="tk-body"
            className="input textarea"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Steps to reproduce, expected vs actual…"
            rows={8}
          />
        </div>
      </div>
        {mode === 'edit' && id && <CommentsPanel ticketId={id} />}
      </div>

      {confirmDelete && (
        <Modal title="Delete ticket" onClose={() => setConfirmDelete(false)}>
          <p style={{ marginTop: 0 }}>
            Delete this ticket and its comments? This cannot be undone.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost btn-auto" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button className="btn btn-danger btn-auto" onClick={doDelete} disabled={busy}>
              Delete
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
