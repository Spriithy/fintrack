import { Tabs, TabList, Tab, TabPanel } from 'react-aria-components'
import { BarChart3, Receipt } from 'lucide-react'
import type { Portfolio } from '@/types'
import { PortfolioHeroHeader } from './PortfolioHeroHeader'
import { PortfolioOverview } from './PortfolioOverview'
import { TransactionsTable } from './TransactionsTable'

interface PortfolioDetailProps {
  portfolio: Portfolio
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onBulkEntry: () => void
}

export function PortfolioDetail({ portfolio, onBack, onEdit, onDelete, onBulkEntry }: PortfolioDetailProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Header */}
      <PortfolioHeroHeader
        portfolio={portfolio}
        onBack={onBack}
        onEdit={onEdit}
        onDelete={onDelete}
        onBulkEntry={onBulkEntry}
      />

      {/* Tabs */}
      <Tabs defaultSelectedKey="overview">
        <TabList className="flex gap-1 border-b border-border">
          <Tab
            id="overview"
            className={({ isSelected }) =>
              `flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px outline-none
               ${isSelected
                 ? 'text-primary border-primary'
                 : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
               }`
            }
          >
            <BarChart3 className="w-4 h-4" />
            Aperçu
          </Tab>
          <Tab
            id="operations"
            className={({ isSelected }) =>
              `flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px outline-none
               ${isSelected
                 ? 'text-primary border-primary'
                 : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
               }`
            }
          >
            <Receipt className="w-4 h-4" />
            Opérations
          </Tab>
        </TabList>

        <TabPanel id="overview" className="pt-6 outline-none">
          <PortfolioOverview portfolioId={portfolio.id} currency={portfolio.currency} />
        </TabPanel>

        <TabPanel id="operations" className="pt-6 outline-none">
          <TransactionsTable portfolioId={portfolio.id} currency={portfolio.currency} />
        </TabPanel>
      </Tabs>
    </div>
  )
}
