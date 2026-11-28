import { useCallback, useEffect, useState } from "react"
import { ArrowDownRight, Plus, Trash2 } from "lucide-react"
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
import { DeleteConfirm } from "./delete-confirm"
import { detailOf, fmtEur, type Account } from "./shared"

export function AccountsSection() {
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await api<{ accounts: Account[] }>("/api/finance/overview")
      setAccounts(data.accounts)
      setLoadError(null)
    } catch (e) {
      setLoadError(detailOf(e))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // --- add-account dialog ---
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [desc, setDesc] = useState("")
  const [dareIncreases, setDareIncreases] = useState(true)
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
        }),
      })
      setName("")
      setDesc("")
      setDareIncreases(true)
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
      <div className="flex justify-end">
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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">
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
                    <div className="text-xs font-normal text-muted-foreground">
                      {a.description}
                    </div>
                  )}
                </TableCell>
                <TableCell
                  className="text-right font-medium tabular-nums"
                  style={a.balance < 0 ? { color: "#d03b3b" } : undefined}
                >
                  {fmtEur(a.balance)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete ${a.name}`}
                    onClick={() => setConfirm(a)}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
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
