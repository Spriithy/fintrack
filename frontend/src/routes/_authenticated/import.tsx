'use client'

import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ImportDataPage } from '@/components/import/ImportDataPage'

const importSearchSchema = z.object({
  portfolioId: z.number().optional(),
})

export const Route = createFileRoute('/_authenticated/import')({
  validateSearch: importSearchSchema,
  component: ImportRoute,
})

function ImportRoute() {
  return <ImportDataPage />
}
