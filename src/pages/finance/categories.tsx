import { useCallback, useEffect, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { api } from "@/lib/api"
import { CategoryIcon, ICON_NAMES } from "@/lib/category-icons"
import { DeleteConfirm } from "./delete-confirm"
import { detailOf } from "./shared"

interface Category {
  id: number
  name: string
  icon: string
  sort_order: number
}

// Plain <select> styled to sit next to Input.
const selectCls =
  "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

export function CategoriesSection() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setCategories(await api<Category[]>("/api/finance/categories"))
  }, [])

  useEffect(() => {
    load().catch((e) => setError(detailOf(e)))
  }, [load])

  // --- create / edit (one dialog, edit pre-fills) ---
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState("")
  const [icon, setIcon] = useState("Landmark")
  const [order, setOrder] = useState("")
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const openAdd = () => {
    setEditing(null)
    setName("")
    setIcon("Landmark")
    setOrder("")
    setSaveError(null)
    setOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setName(cat.name)
    setIcon(cat.icon)
    setOrder(String(cat.sort_order))
    setSaveError(null)
    setOpen(true)
  }

  const submit = async () => {
    if (!name.trim()) return
    setSaving(true)
    setSaveError(null)
    try {
      const body = JSON.stringify({
        name: name.trim(),
        icon,
        sort_order: order === "" ? undefined : Number(order),
      })
      if (editing) {
        await api(`/api/finance/categories/${editing.id}`, {
          method: "PUT",
          body,
        })
      } else {
        await api("/api/finance/categories", { method: "POST", body })
      }
      setOpen(false)
      await load()
    } catch (e) {
      setSaveError(detailOf(e))
    } finally {
      setSaving(false)
    }
  }

  // --- delete ---
  const [confirm, setConfirm] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const doDelete = async () => {
    if (!confirm) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api(`/api/finance/categories/${confirm.id}`, { method: "DELETE" })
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
          <DialogTrigger
            render={<Button size="sm" onClick={openAdd}><Plus /> Add Category</Button>}
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit category" : "Add category"}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="category name"
              />
              <div className="flex items-center gap-2">
                <select
                  className={selectCls}
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  aria-label="Icon"
                >
                  {ICON_NAMES.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="flex items-center text-muted-foreground">
                  <CategoryIcon name={icon} className="size-4" />
                </span>
              </div>
              <Input
                type="number"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                placeholder="sort order (optional)"
              />
              {saveError && (
                <Alert variant="destructive">
                  <AlertTitle>Could not save</AlertTitle>
                  <AlertDescription>{saveError}</AlertDescription>
                </Alert>
              )}
            </div>
            <DialogFooter>
              <Button size="sm" onClick={submit} disabled={saving || !name.trim()}>
                {saving ? "Saving…" : "Submit"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not load</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {deleteError && (
        <Alert variant="destructive">
          <AlertTitle>Delete failed</AlertTitle>
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}

      {categories != null && categories.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Sort order</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell className="font-medium">
                  <span className="mr-1.5 inline-flex items-center align-middle text-muted-foreground">
                    <CategoryIcon name={cat.icon} className="size-4" />
                  </span>
                  {cat.name}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {cat.sort_order}
                </TableCell>
                <TableCell className="text-right">
                  <span className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Edit ${cat.name}`}
                      onClick={() => openEdit(cat)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => setConfirm(cat)}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <DeleteConfirm
        label={confirm?.name ?? null}
        description="Accounts in this category become uncategorized."
        deleting={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={doDelete}
      />
    </section>
  )
}
