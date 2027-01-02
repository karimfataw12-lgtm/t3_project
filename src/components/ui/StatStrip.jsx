import './StatStrip.css';

// mini dashboard for a records page. Each card counts the rows its test matches,
// and tapping it shows exactly those rows.
export default function StatStrip({ cards, rows, active, onSelect }) {
  return (
    <div className="stats" role="group" aria-label="Summary and filters">
      {cards.map((card) => (
        <button type="button" key={card.key} className={active === card.key ? 'stat on' : 'stat'}
          aria-pressed={active === card.key} onClick={() => onSelect(active === card.key ? '' : card.key)}>
          <span>{card.label}</span>
          <strong>{card.value ? card.value(rows) : rows.filter(card.test).length}</strong>
        </button>
      ))}
    </div>
  );
}
