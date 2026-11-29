import { iconPath } from './icons';

interface Props {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
  /** Accessible label; omit for decorative icons. */
  label?: string;
}

export function Icon({ name, size = 20, className, strokeWidth = 2, label }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={iconPath(name)} />
    </svg>
  );
}
