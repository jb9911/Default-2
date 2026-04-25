import { LucideIcon } from 'lucide-react'

interface Props {
  title: string
  icon: LucideIcon
  children: React.ReactNode
  className?: string
}

export default function SectionCard({ title, icon: Icon, children, className }: Props) {
  return (
    <div className={`card ${className ?? ''}`}>
      <div className="section-heading mb-5">
        <Icon className="h-4.5 w-4.5 text-[#c9a84c]" />
        {title}
      </div>
      {children}
    </div>
  )
}
