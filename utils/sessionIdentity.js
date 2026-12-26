// Client cache identity only. Authorization is always checked by the server.
export function claims(token) {
  try {
    const body = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    return JSON.parse(atob(body))
  } catch { return null }
}

export function sessionIdentity(token) {
  return claims(token)?.sid || token || null
}
