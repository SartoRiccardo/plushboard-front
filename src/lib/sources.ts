export type SourceStatus = "fresh" | "stale" | "error" | "never"

// Nav: section labels (no path) render as headings; items below them link.
// `wip` items render grayed under the WIP section of the sidebar.
export interface NavItem {
  label: string
  path?: string
  source?: string | null
  wip?: boolean
}

export const NAV: NavItem[] = [
  { label: "Finance" },
  { label: "Accounts", path: "/finance/accounts" },
  { label: "Transactions", path: "/finance/movements" },
  { label: "Products", path: "/finance/products" },
  { label: "WIP", wip: true },
  { label: "Overview", path: "/", source: null, wip: true },
  { label: "Traffic", path: "/traffic", source: "plausible", wip: true },
  { label: "Search", path: "/search", source: "gsc", wip: true },
  { label: "Merchant", path: "/merchant", source: "mc", wip: true },
  { label: "GEO", path: "/geo", source: "giphy", wip: true },
  { label: "Keywords", path: "/keywords", source: "dataforseo", wip: true },
  { label: "Backlinks", path: "/backlinks", source: "dataforseo", wip: true },
  { label: "Sales", path: "/sales", wip: true },
  { label: "Settings", path: "/settings", wip: true },
]
