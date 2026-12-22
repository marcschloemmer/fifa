import { useState } from 'react'

interface Props { src: string | null; alt: string; className?: string }

function Silhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden="true">
      <circle cx="50" cy="34" r="19" />
      <path d="M12 98c0-24 17-38 38-38s38 14 38 38z" />
    </svg>
  )
}

export function PlayerImage({ src, alt, className = '' }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) return <Silhouette className={`${className} opacity-40`} />
  return (
    <img
      src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" draggable={false}
      onError={() => setFailedSrc(src)} className={`${className} object-contain`}
    />
  )
}
