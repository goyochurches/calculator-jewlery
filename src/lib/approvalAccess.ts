/**
 * Who may decide a quote — approve it or reject it.
 *
 * The rule is the approver list in Configuration, not the ADMIN role: the shop
 * has several admin accounts, and the decision belongs to the one person put
 * on that list. That same list already receives the approval email, so
 * authority and notification can't drift apart.
 *
 * An empty list falls back to ADMIN, so a blank setting never leaves the shop
 * unable to approve anything.
 *
 * The backend enforces the same rule in QuoteApprovalService.canApprove —
 * hiding the button is a courtesy, not a permission. Change both together.
 */
export function canApproveQuotes(
  user: { id?: number; role?: string } | null | undefined,
  approvalUserIds: string | null | undefined,
): boolean {
  if (!user) return false
  const ids = (approvalUserIds ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (ids.length === 0) return user.role === 'ADMIN'
  return ids.includes(String(user.id))
}
