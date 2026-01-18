'use client'

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { DashboardPage } from '@/components/dashboard/DashboardPage'

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardRoute,
})

function DashboardRoute() {
  const navigate = useNavigate()

  const handleSelectPortfolio = (portfolioId: number) => {
    void navigate({
      to: '/portfolios/$portfolioId',
      params: { portfolioId: String(portfolioId) },
    })
  }

  return <DashboardPage onSelectPortfolio={handleSelectPortfolio} />
}
