import { ARROW, LETTERS, PETAL } from './geometry';

export const Mark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="-74 -74 148 148" fill="currentColor" aria-hidden="true">
    {Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45})`}><path d={PETAL} /><path d={ARROW} /></g>)}
  </svg>
);

export const Wordmark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 205.6 28.9" fill="currentColor" fillRule="evenodd" role="img" aria-label="Athelia">
    {LETTERS.map((d, i) => <g key={i} style={{ '--i': i } as React.CSSProperties}><path d={d} /></g>)}
  </svg>
);
