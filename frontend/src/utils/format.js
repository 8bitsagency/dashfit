// Format Guaranies currency (no decimals)
export function formatGs(amount) {
  if (amount == null) return '0 Gs';
  return new Intl.NumberFormat('es-PY').format(amount) + ' Gs';
}

// Format date to local string
export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('es-PY');
}
