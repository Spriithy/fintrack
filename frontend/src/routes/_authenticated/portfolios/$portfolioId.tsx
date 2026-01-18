'use client'

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PortfolioDetail } from '@/components/portfolios/PortfolioDetail'

export const Route = createFileRoute('/_authenticated/portfolios/$portfolioId')({
  component: PortfolioDetailRoute,
})

function PortfolioDetailRoute() {
  const { portfolioId } = Route.useParams()
  const navigate = useNavigate()

  const handleBack = () => {
    void navigate({ to: '/portfolios' })
  }

  return (
    <PortfolioDetail
      portfolioId={Number(portfolioId)}
      onBack={handleBack}
    />
  )
}
