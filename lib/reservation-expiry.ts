import type { Reservation } from './demo-data'

const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const dayMs = 86_400_000

export type ReservationAlert = { reservation: Reservation; daysLeft: number }

export function localDateISO(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function calendarDay(year: number, month: number, day: number) {
  const stamp = Date.UTC(year, month, day)
  const date = new Date(stamp)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day ? stamp : undefined
}

function expiryDay(reservation: Reservation, year: number, today: number) {
  if (reservation.expiresOn) {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reservation.expiresOn)
    return iso ? calendarDay(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : undefined
  }

  // Existing browser data stores a Spanish day and month without a year.
  const legacy = /^Vence (\d{1,2}) ([a-z]{3})$/i.exec(reservation.date.trim())
  if (!legacy) return undefined
  const month = months.indexOf(legacy[2].toLowerCase())
  if (month < 0) return undefined

  return [year, year - 1, year + 1]
    .map(candidate => calendarDay(candidate, month, Number(legacy[1])))
    .filter((date): date is number => date !== undefined)
    .sort((a, b) => Math.abs(a - today) - Math.abs(b - today))[0]
}

export function reservationAlerts(reservations: Reservation[], now = new Date()): ReservationAlert[] {
  const year = now.getFullYear()
  const today = Date.UTC(year, now.getMonth(), now.getDate())

  return reservations.flatMap(reservation => {
    if (reservation.status !== 'Activa') return []
    const expiry = expiryDay(reservation, year, today)
    if (expiry === undefined) return []
    const daysLeft = (expiry - today) / dayMs
    return daysLeft <= 7 ? [{ reservation, daysLeft }] : []
  }).sort((a, b) => a.daysLeft - b.daysLeft)
}

export function expiryStatus(daysLeft: number) {
  if (daysLeft < 0) {
    const days = Math.abs(daysLeft)
    return days === 1 ? 'Venció ayer' : `Venció hace ${days} días`
  }
  if (daysLeft === 0) return 'Vence hoy'
  if (daysLeft === 1) return 'Vence mañana'
  return `Vence en ${daysLeft} días`
}
