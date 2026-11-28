import { useCallback, useEffect, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
import { DeleteConfirm } from "./delete-confirm"
import { detailOf, type Product } from "./shared"

export function ProductsSection() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setProducts(await api<Product[]>("/api/finance/products"))
  }, [])

  useEffect(() => {
    load().catch((e) => setError(detailOf(e)))
  }, [load])

  // --- add product ---
  const [open, setOpen] = useState(false)
  const [prodName, setProdName] = useState("")
  const [prodPrice, setProdPrice] = useState("")
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const addProduct = async () => {
    const price = Number(prodPrice)
    if (!prodName.trim() || !(price > 0)) return
    setAdding(true)
    setAddError(null)
    try {
      await api("/api/finance/products", {
        method: "POST",
        body: JSON.stringify({ name: prodName.trim(), unit_price: price }),
      })
      setProdName("")
      setProdPrice("")
      setOpen(false)
      await load()
    } catch (e) {
      setAddError(detailOf(e))
    } finally {
      setAdding(false)
    }
  }

  // --- delete ---
  const [confirm, setConfirm] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const doDelete = async () => {
    if (!confirm) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api(`/api/finance/products/${confirm.id}`, { method: "DELETE" })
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
          <DialogTrigger render={<Button size="sm"><Plus /> Add Product</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add product</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <Input
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="product name"
              />
              <Input
                type="number"
                step="any"
                min="0"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="unit price €"
              />
              {addError && (
                <Alert variant="destructive">
                  <AlertTitle>Could not add product</AlertTitle>
                  <AlertDescription>{addError}</AlertDescription>
                </Alert>
              )}
            </div>
            <DialogFooter>
              <Button
                size="sm"
                onClick={addProduct}
                disabled={adding || !prodName.trim() || !(Number(prodPrice) > 0)}
              >
                {adding ? "adding…" : "Submit"}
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
      {addError && (
        <Alert variant="destructive">
          <AlertTitle>Could not add product</AlertTitle>
          <AlertDescription>{addError}</AlertDescription>
        </Alert>
      )}
      {deleteError && (
        <Alert variant="destructive">
          <AlertTitle>Delete failed</AlertTitle>
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}

      {products != null && products.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Unit price</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">
                  {p.name}
                  {!p.active && (
                    <Badge variant="outline" className="ml-2 text-[10px]">
                      inactive
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  € {p.unit_price.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => setConfirm(p)}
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
        description="This removes the row for good."
        deleting={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={doDelete}
      />
    </section>
  )
}
