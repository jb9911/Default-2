import { AlertTriangle } from 'lucide-react'

interface Props {
  label: string
  value: string | number | boolean | null | undefined
  flagged?: boolean
  flagReason?: string
  className?: string
}

export default function AbstractField({ label, value, flagged, flagReason, className }: Props) {
  const displayValue =
    value === null || value === undefined
      ? 'N/A'
      : typeof value === 'boolean'
      ? value
        ? 'Yes'
        : 'No'
      : String(value)

  return (
    <div className={className}>
      <p className="field-label">{label}</p>
      <div className="mt-1 flex items-start gap-1.5">
        <p className={`field-value ${value === null || value === undefined ? 'text-gray-400 italic' : ''}`}>
          {displayValue}
        </p>
        {flagged && (
          <span
            title={flagReason || 'Low confidence — please verify'}
            className="mt-0.5 flex-shrink-0"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          </span>
        )}
      </div>
      {flagged && flagReason && (
        <p className="mt-1 text-xs text-amber-600">{flagReason}</p>
      )}
    </div>
  )
}
