import { Building2 } from 'lucide-react'
import type { BrokerConfig } from './types'

export type { BrokerConfig }

export const BROKERS: BrokerConfig[] = [
  {
    id: 'ibkr',
    name: 'Interactive Brokers',
    description: 'Import depuis un rapport d\'activité IBKR (CSV)',
    fileTypes: ['text/csv', 'application/vnd.ms-excel'],
    fileExtensions: ['.csv'],
    icon: Building2,
  },
  {
    id: 'saxo',
    name: 'Saxo Bank',
    description: 'Import depuis un rapport d\'activité Saxo (XLSX)',
    fileTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
    fileExtensions: ['.xlsx', '.xls'],
    icon: Building2,
  },
  // Future brokers can be added here:
  // {
  //   id: 'degiro',
  //   name: 'Degiro',
  //   description: 'Import depuis un rapport Degiro',
  //   fileTypes: ['text/csv'],
  //   fileExtensions: ['.csv'],
  //   icon: Building2,
  // },
  // {
  //   id: 'trade-republic',
  //   name: 'Trade Republic',
  //   description: 'Import depuis Trade Republic',
  //   fileTypes: ['application/pdf'],
  //   fileExtensions: ['.pdf'],
  //   icon: Building2,
  // },
]

export function getBrokerById(id: string): BrokerConfig | undefined {
  return BROKERS.find(b => b.id === id)
}
