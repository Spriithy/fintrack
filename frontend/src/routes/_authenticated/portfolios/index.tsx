'use client'

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PortfoliosPage } from '@/components/portfolios/PortfoliosPage'

export const Route = createFileRoute('/_authenticated/portfolios/')({
  component: PortfoliosRoute,
})

function PortfoliosRoute() {
  const navigate = useNavigate()

  const handleSelectPortfolio = (portfolioId: number) => {
    void navigate({
      to: '/portfolios/$portfolioId',
      params: { portfolioId: String(portfolioId) },
    })
  }

  return <PortfoliosPage onSelectPortfolio={handleSelectPortfolio} />
}
