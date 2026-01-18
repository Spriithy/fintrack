import { Building2, CheckCircle2, Loader2, RefreshCw, Unlink2 } from 'lucide-react'
import type { BrokerAccount } from '@/types'

interface LinkedAccountCardProps {
  account: BrokerAccount
  isUnlinking: boolean
  isSyncing: boolean
  onSync: () => void
  onUnlink: () => void
}

export function LinkedAccountCard({
  account,
  isUnlinking,
  isSyncing,
  onSync,
  onUnlink,
}: LinkedAccountCardProps) {
  return (
    <div className="p-4 border border-border rounded-xl bg-muted/20">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-primary-muted/50 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-primary/50" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">
              {account.display_name}
            </span>
            <span className="px-2 py-0.5 text-xs bg-muted rounded-full text-muted-foreground">
              {account.currency}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            ID: {account.account_id}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onSync}
            disabled={isSyncing || isUnlinking}
            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary-muted/50 rounded-lg transition-colors disabled:opacity-50"
            title="Synchroniser"
          >
            {isSyncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={onUnlink}
            disabled={isUnlinking || isSyncing}
            className="p-2 text-muted-foreground hover:text-negative hover:bg-negative-muted/50 rounded-lg transition-colors disabled:opacity-50"
            title="Delier le compte"
          >
            {isUnlinking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Unlink2 className="w-4 h-4" />
            )}
          </button>
          <CheckCircle2 className="w-5 h-5 text-positive" />
        </div>
      </div>
    </div>
  )
}
