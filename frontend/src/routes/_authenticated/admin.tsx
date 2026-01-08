'use client'

import { createFileRoute } from '@tanstack/react-router'
import { AdminPage } from '@/components/admin/AdminPage'

export const Route = createFileRoute('/_authenticated/admin')({
  component: AdminRoute,
})

function AdminRoute() {
  return <AdminPage />
}
