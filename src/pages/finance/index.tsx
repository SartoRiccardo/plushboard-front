import { Navigate, Outlet } from "react-router-dom"

// /finance layout; sections live in the sidebar, these are real routes.
export function FinanceLayout() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold">Finance</h1>
      <Outlet />
    </div>
  )
}

// /finance → accounts by default
export function FinanceIndex() {
  return <Navigate to="/finance/accounts" replace />
}
