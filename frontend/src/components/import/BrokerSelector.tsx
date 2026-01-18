import { Button } from 'react-aria-components'
import { Upload } from 'lucide-react'
import { BROKERS, type BrokerConfig } from './brokers/registry'

interface BrokerSelectorProps {
  onSelect: (brokerId: string) => void
}

export function BrokerSelector({ onSelect }: BrokerSelectorProps) {
  return (
    <div className="space-y-4">
      <h2 className="font-medium text-foreground">Sélectionnez votre courtier</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {BROKERS.map((broker: BrokerConfig) => {
          const Icon = broker.icon
          return (
            <Button
              key={broker.id}
              onPress={() => onSelect(broker.id)}
              className="flex items-start gap-4 p-5 bg-surface border border-border rounded-xl hover:border-primary/50 hover:bg-surface-elevated transition-all text-left group outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 data-[pressed]:scale-[0.99]"
            >
              <div className="p-3 bg-primary-muted rounded-lg group-hover:bg-primary/20 transition-colors">
                <Icon className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground">{broker.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{broker.description}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Formats : {broker.fileExtensions.join(', ')}
                </p>
              </div>
            </Button>
          )
        })}
      </div>

      {/* Placeholder for future brokers */}
      <div className="flex items-center gap-4 p-5 bg-muted/30 border border-dashed border-border rounded-xl">
        <div className="p-3 bg-muted rounded-lg">
          <Upload className="w-6 h-6 text-muted-foreground" />
        </div>
        <div>
          <h3 className="font-medium text-muted-foreground">Autres courtiers</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Support pour Degiro, Trade Republic, Boursorama... bientôt disponible
          </p>
        </div>
      </div>
    </div>
  )
}
