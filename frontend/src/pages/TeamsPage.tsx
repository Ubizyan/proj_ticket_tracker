import { useEffect, useState } from 'react';
import { api, ApiError, type Team } from '../api';
import { Modal } from '../components/Modal';

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  }) + ', ' + d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TeamsPage() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [deleting, setDeleting] = useState<Team | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function load() {
    setLoadError(null);
    try {
      setTeams(await api.listTeams());
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load teams.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditing('new');
    setName('');
    setFormError(null);
  }
  function openEdit(team: Team) {
    setEditing(team);
    setName(team.name);
    setFormError(null);
  }

  async function submitForm() {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Team name must not be empty.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      if (editing === 'new') {
        await api.createTeam(trimmed);
      } else if (editing) {
        await api.renameTeam(editing.id, trimmed);
      }
      setEditing(null);
      await load();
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
      await api.deleteTeam(deleting.id);
      setDeleting(null);
      await load();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not delete team.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Teams</h1>
          <p className="muted">All verified users can view and manage all teams.</p>
        </div>
        <button className="btn btn-primary btn-auto" onClick={openCreate}>
          + Create team
        </button>
      </div>

      {loadError && <div className="alert alert-error">{loadError}</div>}

      {teams === null && !loadError && (
        <div className="loader">Loading teams…</div>
      )}

      {teams && teams.length === 0 && (
        <div className="empty">
          <p>No teams yet.</p>
          <button className="btn btn-primary btn-auto" onClick={openCreate}>
            Create your first team
          </button>
        </div>
      )}

      {teams && teams.length > 0 && (
        <>
          <div className="card table-card">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="num">Tickets</th>
                  <th className="num">Epics</th>
                  <th>Modified</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((t) => {
                  const locked = t.ticketCount > 0 || t.epicCount > 0;
                  return (
                    <tr key={t.id}>
                      <td className="strong">{t.name}</td>
                      <td className="num mono">{t.ticketCount}</td>
                      <td className="num mono">{t.epicCount}</td>
                      <td className="muted mono">{formatWhen(t.modifiedAt)}</td>
                      <td className="actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleting(t);
                          }}
                          disabled={locked}
                          title={
                            locked
                              ? 'Delete is disabled while a team contains tickets or epics'
                              : 'Delete team'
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
            Delete is disabled while a team contains tickets or epics.
          </p>
        </>
      )}

      {editing !== null && (
        <Modal
          title={editing === 'new' ? 'Create team' : 'Rename team'}
          onClose={() => setEditing(null)}
        >
          {formError && <div className="alert alert-error">{formError}</div>}
          <div className="field">
            <label htmlFor="team-name">Team name</label>
            <input
              id="team-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Platform Engineering"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') void submitForm();
              }}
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
        <Modal title="Delete team" onClose={() => setDeleting(null)}>
          {deleteError && <div className="alert alert-error">{deleteError}</div>}
          <p style={{ marginTop: 0 }}>
            Delete <strong>{deleting.name}</strong>? This cannot be undone.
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
