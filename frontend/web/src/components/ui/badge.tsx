import { cn } from '@/lib/utils';

const badgeVariants = {
  default:  'bg-surface-100 text-surface-700 border-surface-200',
  brand:    'bg-brand-50 text-brand-700 border-brand-200',
  success:  'bg-success-50 text-success-700 border-green-200',
  warning:  'bg-warning-50 text-warning-700 border-amber-200',
  danger:   'bg-danger-50 text-danger-700 border-red-200',
  info:     'bg-info-50 text-info-700 border-blue-200',
} as const;

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof badgeVariants;
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-caption font-medium transition-colors',
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
