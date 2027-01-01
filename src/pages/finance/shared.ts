// Types + helpers shared by the finance sub-sections.

export interface Account {
  id: number
  name: string
  description: string | null
  dare_increases: boolean
  category_id: number | null
  sort_order: number
  dare_sum: number
  avere_sum: number
  balance: number
}

export interface MovementLeg {
  account: string
  account_id: number
  side: "dare" | "avere"
  amount: number
  dare_increases: boolean
  eur_amount: number
}

export interface Movement {
  id: number
  date: string
  description: string | null
  currency: "EUR" | "USD"
  legs: MovementLeg[]
  eur_amount: number
  source: string
}

export interface LedgerPage {
  items: Movement[]
  total: number
  page: number
  pages: number
}

export interface Product {
  id: number
  name: string
  unit_price: number
  currency: string
  active: boolean
}

export const fmtEur = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" }).format(n)

// api() rejects with "${status}: ${body}" — surface just the server's detail text.
export function detailOf(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  const m = /^\d+: ([\s\S]*)$/.exec(msg)
  if (!m) return msg
  try {
    const d = JSON.parse(m[1])?.detail
    if (typeof d === "string") return d
    if (Array.isArray(d))
      // pydantic 422: [{loc: ["body","description"], msg: "Field required"}, …]
      return d
        .map((x: { loc?: (string | number)[]; msg?: string }) => {
          const loc = (x.loc ?? []).filter((p) => p !== "body").join(".")
          return loc ? `${loc}: ${x.msg}` : (x.msg ?? "")
        })
        .join("; ")
  } catch {
    // body wasn't JSON — show it raw
  }
  return m[1]
}

// Plain <select> styled to sit next to Input.
export const selectCls =
  "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
