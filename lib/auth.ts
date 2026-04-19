export const ADMIN_EMAIL = 'jsivacik@gmail.com'
export const ALLOWED_EMAILS = ['jsivacik@gmail.com', 'sivacisko.samo@gmail.com']

export function isAllowed(email: string | null | undefined): boolean {
  return ALLOWED_EMAILS.includes(email ?? '')
}

export function isAdmin(email: string | null | undefined): boolean {
  return email === ADMIN_EMAIL
}
