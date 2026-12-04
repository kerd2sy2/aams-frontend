export function getEmployeeWorkStatus(emp?: { work_status?: string | null } | null): string {
  return String(emp?.work_status || 'ACTIVE')
    .trim()
    .toUpperCase();
}

/**
 * Returns true if the employee is marked as absconded or resigned (`هروب / استقالة`).
 */
export function isAbscondedOrResigned(emp?: { work_status?: string | null } | null): boolean {
  const ws = getEmployeeWorkStatus(emp);
  return ws === 'ABSCONDED_RESIGNED' || ws.includes('ABSCOND') || ws.includes('RESIGN');
}
