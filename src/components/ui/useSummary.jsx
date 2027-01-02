import { useState } from 'react';
import StatStrip from './StatStrip';
import MiniDonut from './MiniDonut';

const inMonth = (r) => r.date?.startsWith(new Date().toLocaleDateString('en-CA').slice(0, 7));

// mini dashboard for a records page: returns what to draw and the rows to list
export default function useSummary(records, cards, donuts, initial = '') {
  const [period, setPeriod] = useState('all');
  const [filter, setFilter] = useState(initial);
  const scoped = period === 'month' ? records.filter(inMonth) : records;
  const picked = [...cards, ...donuts.flatMap((d) => d.parts)].find((c) => c.key === filter);

  const summary = (
    <>
      <div className="mini-periods" role="group" aria-label="Period">
        {[['month', 'This month'], ['all', 'All time']].map(([key, name]) => (
          <button type="button" key={key} className={period === key ? 'on' : ''} aria-pressed={period === key}
            onClick={() => setPeriod(key)}>{name}</button>
        ))}
      </div>
      <StatStrip cards={cards} rows={scoped} active={filter} onSelect={setFilter} />
      <div className="mini-grid">
        {donuts.map((d) => <MiniDonut key={d.title} title={d.title} parts={d.parts} rows={scoped} active={filter} onSelect={setFilter} />)}
      </div>
    </>
  );

  return { summary, shown: picked ? scoped.filter(picked.test) : scoped, filtered: Boolean(filter) || period === 'month' };
}
