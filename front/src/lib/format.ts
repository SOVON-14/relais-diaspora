export function fmtMontant(montant: number | null | undefined): string {
  if (montant == null) return 'Prix à convenir'
  return `${montant.toLocaleString('fr-FR')} FCFA`
}

export function tempsRelatif(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return "à l'instant"
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`
  return `il y a ${Math.floor(diff / 86400)} j`
}
