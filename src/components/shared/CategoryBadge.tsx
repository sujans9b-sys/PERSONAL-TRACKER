import { CATEGORY_STYLES, type Category, type TransactionType } from '../../lib/finance';

interface CategoryBadgeProps {
  category: Category;
  className?: string;
}

export function CategoryBadge({ category, className = '' }: CategoryBadgeProps) {
  const style = CATEGORY_STYLES[category] ?? {
    hex: '#64748B',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    badgeBorder: 'border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${style.badgeBg} ${style.badgeText} ${style.badgeBorder} ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: style.hex }}
        aria-hidden="true"
      />
      {category}
    </span>
  );
}

interface TypeIndicatorProps {
  type: TransactionType;
}

export function TypeIndicator({ type }: TypeIndicatorProps) {
  if (type === 'income') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <span aria-hidden="true">+</span>
        <span>Income</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 whitespace-nowrap">
      <span aria-hidden="true">-</span>
      <span>Expense</span>
    </span>
  );
}
