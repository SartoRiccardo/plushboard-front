import { useState } from "react"
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom"
import { Menu } from "lucide-react"
import { NAV } from "@/lib/sources"
import { StatusDot } from "@/components/status-dot"
import type { SourceStatus } from "@/lib/sources"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { OverviewProvider, useOverview } from "@/hooks/use-overview"
import { cn } from "@/lib/utils"

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useOverview()
  const sources = data?.sources ?? {}
  const linkCls = (wip?: boolean) => ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground",
      isActive && "bg-muted text-foreground",
      wip && "opacity-50",
    )
  return (
    <>
      {NAV.filter((i) => !i.wip).map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={onNavigate}
          className={linkCls()}
          title={item.source ? sources[item.source]?.error ?? undefined : undefined}
        >
          {item.label}
        </NavLink>
      ))}
      <div className="mt-3 mb-1 px-2.5 text-[10px] font-medium tracking-wider text-muted-foreground/60 uppercase">
        WIP
      </div>
      {NAV.filter((i) => i.wip).map((item) => {
        const sid = item.source
        const info = sid ? sources[sid] : undefined
        const status: SourceStatus = info ? info.status : "never"
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={onNavigate}
            className={linkCls(true)}
            title={info?.error ?? undefined}
          >
            {item.label}
            {sid && <StatusDot status={status} title={`${item.label}: ${status}`} />}
          </NavLink>
        )
      })}
    </>
  )
}

// Sidebar nav: fixed column on desktop, hamburger drawer on mobile.
function Sidebar() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const logoutForm = (after: () => void) => (
    <form
      method="post"
      action="/api/auth/logout"
      onSubmit={after}
    >
      <button
        type="submit"
        className="w-full rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground hover:text-foreground"
      >
        Log out
      </button>
    </form>
  )

  return (
    <>
      {/* mobile top bar: hamburger only */}
      <div className="sticky top-0 z-10 flex h-12 items-center border-b bg-background px-3 sm:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button variant="ghost" size="icon" className="-ml-2" aria-label="Menu">
                <Menu />
              </Button>
            }
          />
          <SheetContent side="left" className="w-64">
            <SheetHeader>
              <SheetTitle>Plushboard</SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-2">
              <NavLinks onNavigate={() => setOpen(false)} />
            </nav>
            <div className="mt-auto px-2 pb-4">
              {logoutForm(() => {
                setOpen(false)
                navigate("/auth/login")
              })}
            </div>
          </SheetContent>
        </Sheet>
        <Link to="/" className="text-base font-semibold tracking-tight">
          Plushboard
        </Link>
      </div>

      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh w-48 shrink-0 flex-col border-r bg-background sm:flex">
        <Link
          to="/"
          className="px-4 py-5 text-base font-semibold tracking-tight"
        >
          Plushboard
        </Link>
        <nav className="flex flex-1 flex-col gap-1 px-2">
          <NavLinks />
        </nav>
        <div className="px-2 pb-4">{logoutForm(() => navigate("/auth/login"))}</div>
      </aside>
    </>
  )
}

export function Shell() {
  return (
    <OverviewProvider>
      <div className="flex min-h-svh flex-col sm:flex-row">
        <Sidebar />
        <main className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>
    </OverviewProvider>
  )
}
