import { NavLink, Navigate, Outlet } from "react-router-dom"
import { cn } from "@/lib/utils"

// /finance layout: title + sub-nav; the sections are real routes.
const SUB = [
  { label: "Accounts", path: "accounts" },
  { label: "Movements", path: "movements" },
  { label: "Products", path: "products" },
  { label: "Categories", path: "categories" },
]

export function FinanceLayout() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-lg font-semibold">Finance</h1>
        <nav className="flex gap-1">
          {SUB.map((s) => (
            <NavLink
              key={s.path}
              to={`/finance/${s.path}`}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground",
                  isActive && "bg-muted text-foreground",
                )
              }
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}

// /finance → accounts by default
export function FinanceIndex() {
  return <Navigate to="/finance/accounts" replace />
}
