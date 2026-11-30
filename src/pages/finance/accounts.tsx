import { useCallback, useEffect, useState } from "react"
import { ArrowDownRight, ChartArea, Map, Plus, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { BoxedCheckbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { api } from "@/lib/api"
import { CategoryIcon } from "@/lib/category-icons"
import { CategoryChart, type BalancePoint } from "./category-chart"
import { DeleteConfirm } from "./delete-confirm"
import { detailOf, fmtEur, type Account } from "./shared"

interface Category {
  id: number
  name: string
  icon: string
  sort_order: number
  show_graph: number
}

// helpers for the DnD order persistence: the flat list order is what gets
// persisted (sort_order = global index); grouping re-sorts by category, so
// the flat order only needs the right order WITHIN each category
function rowsOf(all: Account[], categoryId: number | null): Account[] {
  return all.filter((a) => (a.category_id ?? null) === categoryId)
}

// category sections in their sort order, uncategorized last; the API already
// returns accounts in this order, we just bucket them
function groups(
  accounts: Account[],
  categories: Category[] | null,
): [Category | null, Account[]][] {
  const out: [Category | null, Account[]][] = (categories ?? []).map((cat) => [
    cat,
    rowsOf(accounts, cat.id),
  ])
  const none = rowsOf(accounts, null)
  if (none.length) out.push([null, none])
  return out.filter(([, rows]) => rows.length > 0)
}

export function AccountsSection() {
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [points, setPoints] = useState<BalancePoint[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [data, cats, bot] = await Promise.all([
        api<{ accounts: Account[] }>("/api/finance/overview"),
        api<Category[]>("/api/finance/categories"),
        api<{ points: BalancePoint[] }>("/api/finance/balances-over-time"),
      ])
      setAccounts(data.accounts)
      setCategories(cats)
      setPoints(bot.points)
      setLoadError(null)
    } catch (e) {
      setLoadError(detailOf(e))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // --- drag & drop: reorder within a category, or drop onto another
  // category header to move it there. Persists the full order in one call.
  const [dragging, setDragging] = useState<number | null>(null)

  const persistOrder = async (rows: Account[]) => {
    setAccounts(rows)
    try {
      await api("/api/finance/accounts-order", {
        method: "PUT",
        body: JSON.stringify({
          items: rows.map((a, i) => ({
            id: a.id,
            category_id: a.category_id,
            sort_order: i,
          })),
        }),
      })
    } catch (e) {
      setLoadError(detailOf(e))
      load()
    }
  }

  const moveWithin = (categoryId: number | null, fromId: number, toId: number) => {
    if (!accounts) return
    const inCat = rowsOf(accounts, categoryId)
    const from = inCat.findIndex((a) => a.id === fromId)
    const to = inCat.findIndex((a) => a.id === toId)
    if (from < 0 || to < 0 || from === to) return
    const moved = [...inCat]
    moved.splice(to, 0, moved.splice(from, 1)[0])
    persistOrder([
      ...accounts.filter((a) => (a.category_id ?? null) !== categoryId),
      ...moved,
    ])
  }

  const moveToCategory = (categoryId: number | null) => {
    if (!accounts || dragging == null) return
    const dragged = accounts.find((a) => a.id === dragging)
    if (!dragged || (dragged.category_id ?? null) === categoryId) return
    const moved = { ...dragged, category_id: categoryId }
    persistOrder([...accounts.filter((a) => a.id !== dragging), moved])
    setDragging(null)
  }

  // per-category graph on/off (button in the category header)
  const toggleGraph = async (cat: Category) => {
    const next = cat.show_graph ? 0 : 1
    setCategories((cs) =>
      (cs ?? []).map((c) => (c.id === cat.id ? { ...c, show_graph: next } : c)))
    try {
      await api(`/api/finance/categories/${cat.id}`, {
        method: "PUT",
        body: JSON.stringify({ show_graph: next }),
      })
    } catch (e) {
      setLoadError(detailOf(e))
      load()
    }
  }

  // --- add-account dialog ---
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [desc, setDesc] = useState("")
  const [dareIncreases, setDareIncreases] = useState(true)
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const addAccount = async () => {
    if (!name.trim()) return
    setAdding(true)
    setAddError(null)
    try {
      await api("/api/finance/accounts", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          description: desc.trim() || undefined,
          dare_increases: dareIncreases,
          category_id: categoryId,
        }),
      })
      setName("")
      setDesc("")
      setDareIncreases(true)
      setCategoryId(null)
      setOpen(false)
      await load()
    } catch (e) {
      setAddError(detailOf(e))
    } finally {
      setAdding(false)
    }
  }

  // --- delete ---
  const [confirm, setConfirm] = useState<Account | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const doDelete = async () => {
    if (!confirm) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api(`/api/finance/accounts/${confirm.id}`, { method: "DELETE" })
      setConfirm(null)
      await load()
    } catch (e) {
      setDeleteError(detailOf(e))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex justify-end gap-2">
        <AccountMappings />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm"><Plus /> Add Account</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add account</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="account name"
              />
              <Input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="description (optional)"
              />
              <BoxedCheckbox checked={dareIncreases} onCheckedChange={setDareIncreases}>
                Grows with Dare
              </BoxedCheckbox>
              <select
                className={selectCls}
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                aria-label="Category"
              >
                <option value="">No category</option>
                {(categories ?? []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {addError && (
                <Alert variant="destructive">
                  <AlertTitle>Could not add account</AlertTitle>
                  <AlertDescription>{addError}</AlertDescription>
                </Alert>
              )}
            </div>
            <DialogFooter>
              <Button size="sm" onClick={addAccount} disabled={adding || !name.trim()}>
                {adding ? "adding…" : "Submit"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loadError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}
      {deleteError && (
        <Alert variant="destructive">
          <AlertTitle>Delete failed</AlertTitle>
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}

      {accounts != null && accounts.length > 0 && (
        <Table className="table-fixed text-[13px] sm:text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-28 text-right sm:w-32">Balance</TableHead>
              <TableHead className="w-9" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups(accounts, categories).map(([cat, rows]) => [
              <TableRow
                key={`cat-${cat ? cat.id : "none"}`}
                className="hover:bg-transparent"
                onDragOver={(e) => {
                  if (dragging != null) e.preventDefault()
                }}
                onDrop={() => moveToCategory(cat ? cat.id : null)}
              >
                <TableCell
                  colSpan={3}
                  className="bg-muted/50 px-6 text-sm font-medium text-muted-foreground"
                >
                  <span className="flex items-center gap-1.5">
                    {cat && (
                      <span className="inline-flex items-center">
                        <CategoryIcon name={cat.icon} className="size-3.5" />
                      </span>
                    )}
                    {cat ? cat.name : "Uncategorized"}
                    <span className="text-xs font-normal">({rows.length})</span>
                    {cat && (
                      <span className="ml-auto inline-flex">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label={`${cat.show_graph ? "Disable" : "Enable"} graph for ${cat.name}`}
                                  className={cat.show_graph
                                    ? "text-foreground"
                                    : "text-muted-foreground/40"}
                                  onClick={() => toggleGraph(cat)}
                                >
                                  <ChartArea />
                                </Button>
                              }
                            />
                            <TooltipContent>
                              {cat.show_graph ? "Graph on" : "Graph off"}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </span>
                    )}
                  </span>
                </TableCell>
              </TableRow>,
              cat && !!cat.show_graph && (
                <TableRow key={`chart-${cat.id}`} className="hover:bg-transparent">
                  <TableCell colSpan={3} className="bg-muted/25 px-2 pb-3 pt-2">
                    <CategoryChart
                      accounts={rows.map(({ id, name }) => ({ id, name }))}
                      points={points}
                    />
                  </TableCell>
                </TableRow>
              ),
              ...rows.map((a) => (
                <TableRow
                  key={a.id}
                  draggable
                  onDragStart={() => setDragging(a.id)}
                  onDragEnd={() => setDragging(null)}
                  onDragOver={(e) => {
                    if (dragging != null && dragging !== a.id) e.preventDefault()
                  }}
                  onDrop={(e) => {
                    e.stopPropagation()
                    if (dragging != null && dragging !== a.id) {
                      moveWithin(cat ? cat.id : null, dragging, a.id)
                      setDragging(null)
                    }
                  }}
                  className={dragging === a.id ? "opacity-40" : "cursor-grab"}
                >
                  <TableCell className="truncate px-1.5 font-medium sm:px-2">
                    {a.name}
                    {!a.dare_increases && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <span className="ml-1.5 inline-flex cursor-default items-center align-middle text-muted-foreground">
                                <ArrowDownRight className="size-3.5" />
                              </span>
                            }
                          />
                          <TooltipContent>Grows with Avere</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    {a.description && (
                      <div className="truncate text-xs font-normal text-muted-foreground">
                        {a.description}
                      </div>
                    )}
                  </TableCell>
                  <TableCell
                    className="whitespace-nowrap px-1.5 text-right font-medium tabular-nums sm:px-2"
                    style={a.balance < 0 ? { color: "#d03b3b" } : undefined}
                  >
                    {fmtEur(a.balance)}
                  </TableCell>
                  <TableCell className="w-9 px-0 text-right">
                    {(a.dare_sum !== 0 || a.avere_sum !== 0) ? null : (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete ${a.name}`}
                        onClick={() => setConfirm(a)}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )),
            ])}
          </TableBody>
        </Table>
      )}

      <DeleteConfirm
        label={confirm?.name ?? null}
        description="Accounts referenced by movements cannot be deleted."
        deleting={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={doDelete}
      />
    </section>
  )
}

// --- account mappings: which ledger account each provider books against.
// Unset keys keep the finance daemon in dry-run. Saves immediately.
const MAPPING_LABELS: { key: string; label: string }[] = [
  { key: "stripe_dare", label: "Stripe payout" },
  { key: "paypal_dare", label: "PayPal payout" },
  { key: "stripe_avere", label: "Stripe sale credit" },
  { key: "paypal_avere", label: "PayPal sale credit" },
  { key: "kofi_avere", label: "Ko-fi tip credit" },
]

// Plain <select> styled to sit next to Input.
const selectCls =
  "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function AccountMappings() {
  const [open, setOpen] = useState(false)
  const [mapping, setMapping] = useState<Record<string, number | null> | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [d, ov] = await Promise.all([
        api<{ settings: { finance_accounts: Record<string, number | null> } }>("/api/settings"),
        api<{ accounts: Account[] }>("/api/finance/overview"),
      ])
      setMapping(d.settings.finance_accounts)
      setAccounts(ov.accounts)
      setError(null)
    } catch (e) {
      setError(detailOf(e))
    }
  }, [])

  const put = async (m: Record<string, number | null>) => {
    setMapping(m)
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ k: "finance_accounts", v: m }) })
      setError(null)
    } catch (e) {
      setError(detailOf(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) load() }}>
      <DialogTrigger render={<Button size="sm" variant="outline"><Map /> Account Mappings</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Account mappings</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2 pr-2">
          {mapping && MAPPING_LABELS.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <span className="w-32 text-muted-foreground">{label}</span>
              <select
                className={selectCls + " min-w-0 flex-1"}
                value={mapping[key] ?? ""}
                onChange={(e) =>
                  put({ ...mapping, [key]: e.target.value ? Number(e.target.value) : null })
                }
              >
                <option value="">Not set</option>
                {(accounts ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Save failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
