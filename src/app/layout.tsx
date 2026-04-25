import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AbstractAI — Free AI Lease Abstraction',
  description:
    'Instantly extract key terms from commercial real estate leases using AI. Free, fast, and accurate lease abstraction powered by Claude.',
  keywords: 'lease abstraction, commercial real estate, AI, CRE, lease analysis',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
