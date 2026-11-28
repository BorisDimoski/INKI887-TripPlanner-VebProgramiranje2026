import { categoryLabel, formatMoney } from '../utils/format.js';
const colors = ['#245a4a', '#91ad8b', '#d4b679', '#e6dcca'];
export default function BudgetChart({ expenses, budget }) {
  // filter ги издвојува трошоците за секоја категорија, а reduce ги собира нивните износи.
  const groups = ['stay', 'food', 'transport', 'other'].map((key) => ({
    key,
    total: expenses.filter((e) => e.category === key).reduce((sum, e) => sum + e.amount, 0),
  }));
  const total = groups.reduce((sum, g) => sum + g.total, 0);
  let offset = 0;
  return (
    <div className="budget-chart">
      <div className="chart-heading">
        <div>
          <span className="subtle">Вкупно планирани трошоци</span>
          <h3>{formatMoney(total)}</h3>
        </div>
        <span className={total > budget ? 'badge warning' : 'badge'}>
          {total > budget ? 'Над буџетот' : 'Во рамки на буџетот'}
        </span>
      </div>
      <svg
        viewBox="0 0 400 24"
        role="img"
        aria-label={`Распределба на трошоци: ${groups.map((g) => `${categoryLabel(g.key)} ${formatMoney(g.total)}`).join(', ')}`}
      >
        <rect width="400" height="24" rx="5" fill="#ecefe7" />
        {groups.map((g, i) => {
          // Лентата има 400 SVG-единици. На пример, 30 од вкупно 100 евра зафаќаат 120 единици. Кога нема трошоци, ширината е нула.
          const width = total ? (g.total / total) * 400 : 0;
          // Следниот сегмент почнува точно таму каде што завршил претходниот.
          const x = offset;
          offset += width;
          return <rect key={g.key} x={x} width={width} height="24" fill={colors[i]} />;
        })}
      </svg>
      <div className="chart-legend">
        {groups.map((g, i) => (
          <div key={g.key}>
            <span className="legend-dot" style={{ background: colors[i] }} />
            <span>{categoryLabel(g.key)}</span>
            <strong>{formatMoney(g.total)}</strong>
          </div>
        ))}
      </div>
      {/* Ако трошоците го надминат буџетот, се прикажува надминувањето. Во спротивно се прикажува преостанатиот износ. */}
      <div className="budget-total">
        <span>Планиран буџет: {formatMoney(budget)}</span>
        <strong>
          {total > budget ? 'Надминување' : 'Преостанато'}: {formatMoney(Math.abs(budget - total))}
        </strong>
      </div>
    </div>
  );
}
