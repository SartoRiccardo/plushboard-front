import { useMemo } from "react"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { fmtEur } from "./shared"

export interface BalancePoint {
  date: string
  [key: `b${number}`]: number
}

// Colors from the validated categorical palette (dataviz reference): fixed
// slot per in-category position, light/dark steps via CSS vars (index.css).
// stroke takes var() directly, so dark mode swaps without re-render.
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8]

// One line per account balance over time. Lines (not stacked areas):
// balances cross zero, and stacked fills get ambiguous around a zero axis.
export function CategoryChart(props: {
  accounts: { id: number; name: string }[]
  points: BalancePoint[]
}) {
  const { accounts, points } = props
  const data = useMemo(
    () => (points.length > 1 ? points : []),
    [points],
  )
  if (accounts.length === 0 || data.length === 0) return null
  return (
    <div className="cat-chart h-48 w-full pr-2 text-xs">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={48}
            tick={{ fill: "var(--chart-muted)", fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={52}
            tick={{ fill: "var(--chart-muted)", fontSize: 11 }}
            tickFormatter={(v: number) =>
              new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "EUR",
                notation: "compact",
              }).format(v)
            }
          />
          <Tooltip
            formatter={(v) => fmtEur(Number(v))}
            labelFormatter={(l) => `Until ${l}`}
            contentStyle={{
              background: "var(--chart-surface)",
              border: "1px solid var(--chart-grid)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 11 }} />
          {accounts.map((a, i) => (
            <Line
              key={a.id}
              type="monotone"
              dataKey={`b${a.id}`}
              name={a.name}
              stroke={`var(--series-${SLOTS[i % SLOTS.length]})`}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
