import type { Metadata } from 'next'
import { getAdminSession } from '@/lib/adminAuth'
import AdminDashboardClient from '@/components/admin/AdminDashboardClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin | STENCIL2',
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminPage() {
  const session = getAdminSession()
  return (
    <AdminDashboardClient
      initialAuthenticated={Boolean(session)}
      initialEmail={session?.email ?? null}
    />
  )
}
