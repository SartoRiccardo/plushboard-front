export type SourceStatus = "fresh" | "stale" | "error" | "never"

// Nav item → upstream source owning its status dot. `null` = no dot.
// `wip` items render grayed under the WIP section of the sidebar.
export interface NavItem {
  label: string
  path: string
  source: string | null
  wip?: boolean
}

// Slice 1 wires real statuses from /api/overview; until then every dot reads "never".
export const NAV: NavItem[] = [
  { label: "Finance", path: "/finance", source: null },
  { label: "Overview", path: "/", source: null, wip: true },
  { label: "Traffic", path: "/traffic", source: "plausible", wip: true },
  { label: "Search", path: "/search", source: "gsc", wip: true },
  { label: "Merchant", path: "/merchant", source: "mc", wip: true },
  { label: "GEO", path: "/geo", source: "giphy", wip: true },
  { label: "Keywords", path: "/keywords", source: "dataforseo", wip: true },
  { label: "Backlinks", path: "/backlinks", source: "dataforseo", wip: true },
  { label: "Sales", path: "/sales", source: null, wip: true },
  { label: "Settings", path: "/settings", source: null, wip: true },
]
