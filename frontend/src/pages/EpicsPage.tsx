import { useEffect, useState } from 'react';
import { api, ApiError, type Team, type Epic } from '../api';
import { Modal } from '../components/Modal';

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return (
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ', ' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  );
}

export function EpicsPage() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [teamId, setTeamId] = useState<string>('');
  const [epics, setEpics] = useState<Epic[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Epic | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [deleting, setDeleting] = useState<Epic | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listTeams()
      .then((t) => {
        setTeams(t);
        if (t.length > 0) setTeamId(t[0].id);
      })
      .catch((err) =>
        setLoadError(err instanceof ApiError ? err.message : 'Could not load teams.'),
      );
  }, []);

  async function loadEpics(id: string) {
    setEpics(null);
    setLoadError(null);
    try {
      setEpics(await api.listEpics(id));
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load epics.');
    }
  }

  useEffect(() => {
    if (teamId) void loadEpics(teamId);
  }, [teamId]);

  function openCreate() {
    setEditing('new');
    setTitle('');
    setDescription('');
    setFormError(null);
  }
  function openEdit(epic: Epic) {
    setEditing(epic);
    setTitle(epic.title);
    setDescription(epic.description ?? '');
    setFormError(null);
  }

  async function submitForm() {
    const t = title.trim();
    if (!t) {
      setFormError('Epic title must not be empty.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      if (editing === 'new') {
        await api.createEpic(teamId, t, description.trim());
      } else if (editing) {
        await api.updateEpic(editing.id, t, description.trim());
      }
      setEditing(null);
      await loadEpics(teamId);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.deleteEpic(deleting.id);
      setDeleting(null);
      await loadEpics(teamId);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not delete epic.');
    } finally {
      setBusy(false);
    }
  }

  if (teams === null && !loadError) {
    return <div className="loader">Loading…</div>;
  }

  if (teams && teams.length === 0) {
    return (
      <section>
        <div className="page-head">
          <h1>Epics</h1>
        </div>
        <div className="empty">
          <p>Epics belong to a team. Create a team first.</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Epics</h1>
          <div className="field" style={{ marginTop: 10, marginBottom: 0 }}>
            <label htmlFor="team-select">Team</label>
            <select
              id="team-select"
              className="select"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
            >
              {teams?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn btn-primary btn-auto" onClick={openCreate}>
          + Create epic
        </button>
      </div>

      {loadError && <div className="alert alert-error">{loadError}</div>}

      {epics === null && !loadError && <div className="loader">Loading epics…</div>}

      {epics && epics.length === 0 && (
        <div className="empty">
          <p>No epics in this team yet.</p>
          <button className="btn btn-primary btn-auto" onClick={openCreate}>
            Create your first epic
          </button>
        </div>
      )}

      {epics && epics.length > 0 && (
        <>
          <div className="card table-card">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th className="num">Tickets</th>
                  <th>Modified</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {epics.map((e) => {
                  const locked = e.ticketCount > 0;
                  return (
                    <tr key={e.id}>
                      <td>
                        <div className="strong">{e.title}</div>
                        {e.description && (
                          <div className="muted sub">{e.description}</div>
                        )}
                      </td>
                      <td className="num mono">{e.ticketCount}</td>
                      <td className="muted mono">{formatWhen(e.modifiedAt)}</td>
                      <td className="actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(e)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleting(e);
                          }}
                          disabled={locked}
                          title={
                            locked
                              ? 'Delete is disabled while tickets reference the epic'
                              : 'Delete epic'
                          }
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted table-note">
            Delete is disabled while tickets reference the epic. An epic's team is fixed after creation.
          </p>
        </>
      )}

      {editing !== null && (
        <Modal
          title={editing === 'new' ? 'Create epic' : 'Edit epic'}
          onClose={() => setEditing(null)}
        >
          {formError && <div className="alert alert-error">{formError}</div>}
          <div className="field">
            <label htmlFor="epic-title">Title</label>
            <input
              id="epic-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Checkout reliability"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="epic-desc">Description (optional)</label>
            <textarea
              id="epic-desc"
              className="input textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Improve checkout errors and recovery."
              rows={3}
            />
          </div>
          <div className="modal-actions">
            <button className="btn btn-ghost btn-auto" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="btn btn-primary btn-auto" onClick={submitForm} disabled={busy}>
              {editing === 'new' ? 'Create' : 'Save'}
            </button>
          </div>
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete epic" onClose={() => setDeleting(null)}>
          {deleteError && <div className="alert alert-error">{deleteError}</div>}
          <p style={{ marginTop: 0 }}>
            Delete <strong>{deleting.title}</strong>? This cannot be undone.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost btn-auto" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button className="btn btn-danger btn-auto" onClick={confirmDelete} disabled={busy}>
              Delete
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
