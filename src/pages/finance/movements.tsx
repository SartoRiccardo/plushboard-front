import { useCallback, useEffect, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Wand2, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { fmtDate, romeToday } from "@/lib/format"
import {
  DeleteConfirm,
} from "@/pages/finance/delete-confirm"
import {
  detailOf,
  fmtEur,
  selectCls,
  type Account,
  type LedgerPage,
  type Movement,
} from "./shared"

interface LegRow {
  account_id: string
  side: "dare" | "avere"
  amount: string
  currency: "EUR" | "USD"
}

const newLeg = (): LegRow => ({
  account_id: "",
  side: "dare",
  amount: "",
  currency: "EUR",
})

interface Macro {
  id: number
  name: string
  description_template: string
  inputs: { name: string; kind: "text" | "money_usd" | "money_eur" }[]
}

// Pick a macro, fill its inputs, book the movement.
function FromMacro(props: { onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [macros, setMacros] = useState<Macro[] | null>(null)
  const [picked, setPicked] = useState<Macro | null>(null)
  const [date, setDate] = useState(romeToday())
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setPicked(null)
    setError(null)
    setMacros(await api<Macro[]>("/api/finance/macros"))
  }, [])

  const ready =
    date !== "" &&
    (picked?.inputs ?? []).every(
      (i) => i.kind === "text" || (values[i.name] ?? "").trim() !== "")

  const submit = async () => {
    if (!picked || !ready) return
    setSaving(true)
    setError(null)
    try {
      await api(`/api/finance/macros/${picked.id}/run`, {
        method: "POST",
        body: JSON.stringify({ date, inputs: values }),
      })
      setOpen(false)
      props.onDone()
    } catch (e) {
      setError(detailOf(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) load() }}>
      <DialogTrigger render={<Button size="sm" variant="outline"><Wand2 /> From macro</Button>} />
      <DialogContent>
        {!picked ? (
          <>
            <DialogHeader>
              <DialogTitle>Pick a macro</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              {macros?.map((m) => (
                <Button
                  key={m.id}
                  variant="outline"
                  className="justify-start"
                  onClick={() => { setPicked(m); setValues({}) }}
                >
                  {m.name}
                </Button>
              ))}
              {macros != null && macros.length === 0 && (
                <p className="text-sm text-muted-foreground">No macros defined</p>
              )}
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{picked.name}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-44"
              />
              {picked.inputs.map((i) => (
                <Input
                  key={i.name}
                  type={i.kind === "text" ? "text" : "number"}
                  step={i.kind === "text" ? undefined : "any"}
                  min={i.kind === "text" ? undefined : "0"}
                  value={values[i.name] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [i.name]: e.target.value }))}
                  placeholder={i.kind === "text"
                    ? `${i.name} (optional)`
                    : `${i.name.replace(/_(usd|eur)$/, "")} ${i.kind === "money_usd" ? "$" : "€"}`}
                />
              ))}
              {error && (
                <Alert variant="destructive">
                  <AlertTitle>Could not save</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>
            <DialogFooter>
              <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>
                Back
              </Button>
              <Button size="sm" onClick={submit} disabled={saving || !ready}>
                {saving ? "Saving…" : "Submit"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// Shared add/edit form. Lives inside DialogContent, which unmounts on close —
// so state resets fresh on every open, prefilled when props.edit is set.
function MovementForm(props: { edit: Movement | null; onDone: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [date, setDate] = useState(props.edit?.date ?? romeToday())
  const [desc, setDesc] = useState(props.edit?.description ?? "")
  const [legs, setLegs] = useState<LegRow[]>(() =>
    props.edit
      ? props.edit.legs.map((l) => ({
          account_id: String(l.account_id),
          side: l.side,
          amount: String(l.amount),
          currency: props.edit!.currency,
        }))
      : [newLeg(), { ...newLeg(), side: "avere" }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    api<{ accounts: Account[] }>("/api/finance/overview")
      .then((d) => setAccounts(d.accounts))
      .catch((e) => setError(detailOf(e)))
  }, [])

  const setLeg = (i: number, patch: Partial<LegRow>) =>
    setLegs((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))

  const removeLeg = (i: number) =>
    setLegs((ls) => (ls.length > 2 ? ls.filter((_, j) => j !== i) : ls))

  // balance must hold PER currency: Σ dare == Σ avere in EUR and in USD
  const imbalance = (() => {
    const sums: Record<string, { dare: number; avere: number }> = {}
    for (const l of legs) {
      const amt = Number(l.amount)
      if (!(amt > 0)) continue
      sums[l.currency] ??= { dare: 0, avere: 0 }
      sums[l.currency][l.side] += amt
    }
    return Object.entries(sums)
      .filter(([, s]) => Math.abs(s.dare - s.avere) > 0.01)
      .map(([cur, s]) => `${cur}: dare ${s.dare.toFixed(2)} ≠ avere ${s.avere.toFixed(2)}`)
  })()

  const ready =
    date !== "" &&
    legs.every((l) => l.account_id && Number(l.amount) > 0) &&
    imbalance.length === 0

  const submit = async () => {
    if (!ready) return
    setSaving(true)
    setError(null)
    try {
      const body = JSON.stringify({
        date,
        description: desc.trim() || undefined,
        legs: legs.map((l) => ({
          account_id: Number(l.account_id),
          side: l.side,
          amount: Number(l.amount),
          currency: l.currency,
        })),
      })
      await api(
        props.edit ? `/api/finance/movements/${props.edit.id}` : "/api/finance/movements/multi",
        { method: props.edit ? "PUT" : "POST", body },
      )
      props.onDone()
    } catch (e) {
      setError(detailOf(e))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!props.edit) return
    setSaving(true)
    setError(null)
    try {
      await api(`/api/finance/movements/${props.edit.id}`, { method: "DELETE" })
      props.onDone()
    } catch (e) {
      setError(detailOf(e))
      setConfirmDelete(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{props.edit ? "Edit movement" : "Add movement"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-40"
          />
          <Input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="name"
            className="flex-1"
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-[1fr_6rem_6rem_5rem_2rem] gap-2 text-xs text-muted-foreground">
            <span>Account</span>
            <span>Side</span>
            <span>Amount</span>
            <span>Currency</span>
          </div>
          {legs.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_6rem_6rem_5rem_2rem] items-center gap-2">
              <select
                className={selectCls + " min-w-0"}
                value={l.account_id}
                onChange={(e) => setLeg(i, { account_id: e.target.value })}
                aria-label="Account"
              >
                <option value="">Account…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                className={selectCls}
                value={l.side}
                onChange={(e) => setLeg(i, { side: e.target.value as "dare" | "avere" })}
                aria-label="Side"
              >
                <option value="dare">Dare</option>
                <option value="avere">Avere</option>
              </select>
              <Input
                type="number"
                step="any"
                min="0"
                value={l.amount}
                onChange={(e) => setLeg(i, { amount: e.target.value })}
                placeholder="0.00"
                className="min-w-0"
              />
              <select
                className={selectCls}
                value={l.currency}
                onChange={(e) => setLeg(i, { currency: e.target.value as "EUR" | "USD" })}
                aria-label="Currency"
              >
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Remove leg"
                disabled={legs.length <= 2}
                onClick={() => removeLeg(i)}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => setLegs((ls) => [...ls, newLeg()])}
          >
            <Plus /> Add leg
          </Button>
        </div>
        {imbalance.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>Unbalanced</AlertTitle>
            <AlertDescription>
              {imbalance.join(" · ")} — dare and avere must be equal per
              currency.
            </AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Could not save</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
      <DialogFooter>
        {props.edit && (
          <Button
            variant="ghost"
            size="sm"
            className="mr-auto text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            Delete
          </Button>
        )}
        <Button size="sm" onClick={submit} disabled={saving || !ready}>
          {saving ? "Saving…" : "Submit"}
        </Button>
      </DialogFooter>
      {confirmDelete && (
        <DeleteConfirm
          label={props.edit?.description ?? `movement #${props.edit?.id}`}
          description="The movement and all its legs will be removed from the ledger."
          deleting={saving}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={remove}
        />
      )}
    </>
  )
}

export function MovementsSection() {
  const [ledger, setLedger] = useState<LedgerPage | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [compact, setCompact] = useState(true)

  const loadLedger = useCallback(async (p: number, query: string = "") => {
    try {
      const qs = query ? `&q=${encodeURIComponent(query)}` : ""
      setLedger(await api<LedgerPage>(`/api/finance/movements?page=${p}&per_page=25${qs}`))
      setPage(p)
      setError(null)
    } catch (e) {
      setError(detailOf(e))
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => loadLedger(1, q), 250)
    return () => clearTimeout(t)
  }, [loadLedger, q])

  // --- add / edit modal ---
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Movement | null>(null)

  const openAdd = () => { setEdit(null); setOpen(true) }
  const openEdit = (m: Movement) => { setEdit(m); setOpen(true) }

  const onDone = () => {
    setOpen(false)
    // add → newest first; edit/delete → stay on the current page
    loadLedger(edit ? page : 1, q)
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search"
          className="w-56"
        />
        <div className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCompact((v) => !v)}
        >
          {compact ? "Compact" : "Detailed"}
        </Button>
        <FromMacro onDone={() => loadLedger(1, q)} />
        <Dialog open={open} onOpenChange={setOpen}>
          {!edit && (
            <DialogTrigger render={<Button size="sm" onClick={openAdd}><Plus /> Add Movement</Button>} />
          )}
          <DialogContent className="sm:max-w-2xl">
            {/* key forces a fresh form when switching between rows */}
            <MovementForm key={edit?.id ?? "add"} edit={edit} onDone={onDone} />
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not load</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {ledger != null &&
        (ledger.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No movements yet</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {ledger.items.map((m) => (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Edit movement ${m.description ?? m.id}`}
                  onClick={() => openEdit(m)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      openEdit(m)
                    }
                  }}
                  className="cursor-pointer rounded-lg border px-3 py-2 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
                >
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
                  {!compact && (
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
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground tabular-nums">
                Page {ledger.page} of {ledger.pages} · {ledger.total} movements
              </span>
              <Button
                variant="ghost"
                size="xs"
                disabled={ledger.page <= 1}
                onClick={() => loadLedger(page - 1, q)}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                size="xs"
                disabled={ledger.page >= ledger.pages}
                onClick={() => loadLedger(page + 1, q)}
              >
                Next
              </Button>
            </div>
          </>
        ))}
    </section>
  )
}
