'use client'

import { createFileRoute } from '@tanstack/react-router'
import { ImportTestPage } from '@/components/import/ImportTestPage'

export const Route = createFileRoute('/_authenticated/import')({
  component: ImportRoute,
})

function ImportRoute() {
  return <ImportTestPage />
}
