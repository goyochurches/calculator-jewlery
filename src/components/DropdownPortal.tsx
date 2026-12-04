import { createPortal } from 'react-dom'

/**
 * Mounts a fixed-position layer (dropdown, popover) at the document root.
 *
 * Why this exists: the shared `Card` surface carries `backdrop-blur`, and a
 * backdrop-filter makes that element the containing block for every
 * `position: fixed` descendant. A menu that measures the viewport with
 * getBoundingClientRect and then applies those numbers inside the Card lands
 * hundreds of pixels off — usually below the fold or clipped away, so the
 * button looks dead. Mounting outside every styled ancestor is what makes
 * viewport coordinates mean what they say.
 *
 * This is how the Quotes and Stock action menus broke on 2026-11-27 without
 * anyone editing them: the surface gained the blur, and the menus had been
 * untouched since June. Any new popover positioned in viewport coordinates
 * belongs in here too.
 */
export function DropdownPortal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body)
}
