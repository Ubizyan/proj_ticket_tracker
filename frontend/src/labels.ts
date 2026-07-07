import type { TicketState, TicketType } from './api';

export const TICKET_TYPES: TicketType[] = ['bug', 'feature', 'fix'];

export const TICKET_STATES: TicketState[] = [
  'new',
  'ready_for_implementation',
  'in_progress',
  'ready_for_acceptance',
  'done',
];

const STATE_LABELS: Record<TicketState, string> = {
  new: 'New',
  ready_for_implementation: 'Ready for implementation',
  in_progress: 'In progress',
  ready_for_acceptance: 'Ready for acceptance',
  done: 'Done',
};

const TYPE_LABELS: Record<TicketType, string> = {
  bug: 'Bug',
  feature: 'Feature',
  fix: 'Fix',
};

export const stateLabel = (s: TicketState): string => STATE_LABELS[s];
export const typeLabel = (t: TicketType): string => TYPE_LABELS[t];
