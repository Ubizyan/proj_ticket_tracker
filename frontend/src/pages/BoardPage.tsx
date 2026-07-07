import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  api,
  ApiError,
  type Team,
  type Epic,
  type Ticket,
  type TicketState,
  type TicketType,
} from '../api';
import { TICKET_STATES, TICKET_TYPES, stateLabel, typeLabel } from '../labels';

function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function BoardPage() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [teamId, setTeamId] = useState('');
  const [epics, setEpics] = useState<Epic[]>([]);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<TicketType | ''>('');
  const [epicFilter, setEpicFilter] = useState('');

  const [dragId, setDragId] = useState<string | null>(null);
  const [overState, setOverState] = useState<TicketState | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    api
      .listTeams()
      .then((t) => {
        setTeams(t);
        if (t.length > 0) setTeamId(t[0].id);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Could not load teams.'),
      );
  }, []);

  useEffect(() => {
    if (!teamId) return;
    setTickets(null);
    setError(null);
    Promise.all([api.listTickets(teamId), api.listEpics(teamId)])
      .then(([tk, ep]) => {
        setTickets(tk);
        setEpics(ep);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Could not load board.'),
      );
  }, [teamId]);

  // Filters combined with AND logic, applied client-side.
  const filtered = useMemo(() => {
    if (!tickets) return [];
    const needle = q.trim().toLowerCase();
    return tickets.filter((t) => {
      if (typeFilter && t.type !== typeFilter) return false;
      if (epicFilter && t.epicId !== epicFilter) return false;
      if (needle && !t.title.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [tickets, q, typeFilter, epicFilter]);

  const byState = useMemo(() => {
    const map: Record<TicketState, Ticket[]> = {
      new: [],
      ready_for_implementation: [],
      in_progress: [],
      ready_for_acceptance: [],
      done: [],
    };
    for (const t of filtered) map[t.state].push(t);
    // Most recently modified first.
    for (const s of TICKET_STATES) {
      map[s].sort(
        (a, b) =>
          new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime(),
      );
    }
    return map;
  }, [filtered]);

  async function drop(target: TicketState) {
    setOverState(null);
    const id = dragId;
    setDragId(null);
    if (!id || !tickets) return;
    const moved = tickets.find((t) => t.id === id);
    if (!moved || moved.state === target) return;

    const previous = tickets;
    setMoveError(null);
    // Optimistic move.
    setTickets((ts) =>
      ts!.map((t) =>
        t.id === id
          ? { ...t, state: target, modifiedAt: new Date().toISOString() }
          : t,
      ),
    );
    try {
      const updated = await api.updateTicket(id, { state: target });
      setTickets((ts) => ts!.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      // Return the card to its previous column and report the failure.
      setTickets(previous);
      setMoveError(
        (err instanceof ApiError ? err.message : 'Update failed') +
          ' — the card was returned to its previous column.',
      );
    }
  }

  function clearFilters() {
    setQ('');
    setTypeFilter('');
    setEpicFilter('');
  }

  if (teams === null && !error) return <div className="loader">Loading…</div>;

  if (teams && teams.length === 0) {
    return (
      <section>
        <div className="page-head">
          <h1>Board</h1>
        </div>
        <div className="empty">
          <p>Create a team first, then add tickets to its board.</p>
        </div>
      </section>
    );
  }

  const hasFilters = q.trim() !== '' || typeFilter !== '' || epicFilter !== '';

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="board-team">Team</label>
            <select
              id="board-team"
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
        <button
          className="btn btn-primary btn-auto"
          onClick={() => navigate(`/tickets/new?teamId=${teamId}`)}
        >
          + New ticket
        </button>
      </div>

      {/* Filters */}
      <div className="card filters">
        <div className="field filter-search">
          <label htmlFor="f-q">Search</label>
          <input
            id="f-q"
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title…"
          />
        </div>
        <div className="field">
          <label htmlFor="f-type">Type</label>
          <select
            id="f-type"
            className="select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TicketType | '')}
          >
            <option value="">All types</option>
            {TICKET_TYPES.map((t) => (
              <option key={t} value={t}>
                {typeLabel(t)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-epic">Epic</label>
          <select
            id="f-epic"
            className="select"
            value={epicFilter}
            onChange={(e) => setEpicFilter(e.target.value)}
          >
            <option value="">All epics</option>
            {epics.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.title}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-ghost btn-auto"
          onClick={clearFilters}
          disabled={!hasFilters}
        >
          Clear
        </button>
        <span className="filter-count mono muted">
          {filtered.length} {filtered.length === 1 ? 'ticket' : 'tickets'}
        </span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {moveError && <div className="alert alert-error">{moveError}</div>}

      {tickets === null && !error && <div className="loader">Loading board…</div>}

      {tickets && (
        <div className="board">
          {TICKET_STATES.map((s) => (
            <div
              key={s}
              className={'column' + (overState === s ? ' column-over' : '')}
              onDragOver={(e) => {
                e.preventDefault();
                if (overState !== s) setOverState(s);
              }}
              onDragLeave={(e) => {
                // Only clear when leaving the column, not entering a child.
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setOverState((cur) => (cur === s ? null : cur));
                }
              }}
              onDrop={() => drop(s)}
            >
              <div className="col-head">
                <span className="col-title">{stateLabel(s)}</span>
                <span className="col-count mono">{byState[s].length}</span>
              </div>
              <div className="col-body">
                {byState[s].map((t) => (
                  <div
                    key={t.id}
                    className={'ticket-card' + (dragId === t.id ? ' dragging' : '')}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverState(null);
                    }}
                    onClick={() => navigate(`/tickets/${t.id}`)}
                  >
                    <span className="tag">{typeLabel(t.type)}</span>
                    <div className="card-title">{t.title}</div>
                    <div className="card-foot">
                      <span className="muted">
                        {t.epicTitle ? `Epic: ${t.epicTitle}` : ''}
                      </span>
                      <span className="mono muted card-time">
                        {relTime(t.modifiedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
