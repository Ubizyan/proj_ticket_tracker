// The signature motif: the five-state workflow rendered as a thin track.
// On auth screens it reads as a quiet brand mark; on the board (later step)
// the same five states become the columns.

export function StateTrack({ active = 5 }: { active?: number }) {
  return (
    <div className="state-track" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} data-on={i < active} />
      ))}
    </div>
  );
}
