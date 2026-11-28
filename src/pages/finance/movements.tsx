import { useCallback, useEffect, useState } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { fmtDate } from "@/lib/format"
import { detailOf, fmtEur, type LedgerPage } from "./shared"

export function MovementsSection() {
  const [ledger, setLedger] = useState<LedgerPage | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const loadLedger = useCallback(async (p: number) => {
    try {
      setLedger(await api<LedgerPage>(`/api/finance/movements?page=${p}&per_page=25`))
      setPage(p)
      setError(null)
    } catch (e) {
      setError(detailOf(e))
    }
  }, [])

  useEffect(() => {
    loadLedger(1)
  }, [loadLedger])

  return (
    <section className="flex flex-col gap-3">
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not load</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {ledger != null &&
        (ledger.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">no movements yet</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {ledger.items.map((m) => (
                <div key={m.id} className="rounded-lg border px-3 py-2">
                  <div className="flex items-baseline gap-2">
                    <span className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                      {fmtDate(m.date)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {m.description ?? "–"}
                    </span>
                    <span className="text-sm font-medium tabular-nums">
                      {m.currency === "USD" && "≈ "}
                      {fmtEur(m.eur_amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-col gap-0.5 pl-5">
                    {m.legs.map((l, i) => {
                      // balance effect: dare legs grow dare_increases
                      // accounts, avere legs grow the rest
                      const up = l.side === "dare" ? l.dare_increases : !l.dare_increases
                      const Arrow = up ? ArrowUp : ArrowDown
                      return (
                        <div key={i} className="flex items-center gap-1 text-xs">
                          <Arrow
                            className={`size-3 shrink-0 ${
                              up ? "text-[#0ca30c]" : "text-[#d03b3b]"
                            }`}
                          />
                          <span className="w-32 shrink-0 truncate text-muted-foreground">
                            {l.account}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {fmtEur(l.eur_amount)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground tabular-nums">
                page {ledger.page} of {ledger.pages} · {ledger.total} movements
              </span>
              <Button
                variant="ghost"
                size="xs"
                disabled={ledger.page <= 1}
                onClick={() => loadLedger(page - 1)}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                size="xs"
                disabled={ledger.page >= ledger.pages}
                onClick={() => loadLedger(page + 1)}
              >
                Next
              </Button>
            </div>
          </>
        ))}
    </section>
  )
}
