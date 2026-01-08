import { useState, useEffect } from 'react'

export const ACCENT_COLORS = [
  { name: 'Blue', value: '#3B82F6', hover: '#2563EB' },
  { name: 'Teal', value: '#14B8A6', hover: '#0D9488' },
  { name: 'Purple', value: '#8B5CF6', hover: '#7C3AED' },
  { name: 'Pink', value: '#EC4899', hover: '#DB2777' },
  { name: 'Orange', value: '#F97316', hover: '#EA580C' },
  { name: 'Emerald', value: '#10B981', hover: '#059669' },
] as const

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function applyAccentColor(colorValue: string) {
  const color = ACCENT_COLORS.find(c => c.value === colorValue) || ACCENT_COLORS[0]
  document.documentElement.style.setProperty('--color-primary', color.value)
  document.documentElement.style.setProperty('--color-primary-hover', color.hover)
  document.documentElement.style.setProperty('--color-primary-muted', hexToRgba(color.value, 0.15))
}

export function useAccentColor() {
  const [selectedColor, setSelectedColor] = useState(() => {
    return localStorage.getItem('accent-color') || ACCENT_COLORS[0].value
  })

  useEffect(() => {
    applyAccentColor(selectedColor)
    localStorage.setItem('accent-color', selectedColor)
  }, [selectedColor])

  return { selectedColor, setSelectedColor, colors: ACCENT_COLORS }
}

// Initialize accent color on app load (call once in main layout)
export function initAccentColor() {
  const savedColor = localStorage.getItem('accent-color') || ACCENT_COLORS[0].value
  applyAccentColor(savedColor)
}
