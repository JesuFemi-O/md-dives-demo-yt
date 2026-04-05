import { useSQLQuery } from "@motherduck/react-sql-query";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export const REQUIRED_DATABASES = ["sample_data"];

const N = (v: unknown): number => (v != null ? Number(v) : 0);

const PAYMENT_LABELS: Record<number, string> = {
  0: "Unknown",
  1: "Credit Card",
  2: "Cash",
  3: "No Charge",
  4: "Dispute",
  5: "Voided",
};

export default function NycTaxiOverview() {
  const summary = useSQLQuery(`
    SELECT
      COUNT(*) as total_trips,
      AVG(total_amount) as avg_fare,
      AVG(trip_distance) as avg_distance,
      AVG(tip_amount) as avg_tip
    FROM "sample_data"."nyc"."taxi"
    WHERE tpep_pickup_datetime >= '2022-11-01'
      AND tpep_pickup_datetime < '2022-12-01'
  `);

  const hourly = useSQLQuery(`
    SELECT
      EXTRACT(hour FROM tpep_pickup_datetime)::INTEGER as hour,
      COUNT(*) as trips
    FROM "sample_data"."nyc"."taxi"
    WHERE tpep_pickup_datetime >= '2022-11-01'
      AND tpep_pickup_datetime < '2022-12-01'
    GROUP BY 1 ORDER BY 1
  `);

  const byPayment = useSQLQuery(`
    SELECT
      payment_type,
      COUNT(*) as trips,
      AVG(tip_amount) as avg_tip
    FROM "sample_data"."nyc"."taxi"
    WHERE tpep_pickup_datetime >= '2022-11-01'
      AND tpep_pickup_datetime < '2022-12-01'
      AND payment_type IN (1, 2)
    GROUP BY 1 ORDER BY 2 DESC
  `);

  const summaryRow = Array.isArray(summary.data) ? summary.data[0] : undefined;

  const hourlyData = (Array.isArray(hourly.data) ? hourly.data : []).map((r) => ({
    hour: `${String(N(r.hour)).padStart(2, "0")}:00`,
    trips: N(r.trips),
  }));

  const paymentData = (Array.isArray(byPayment.data) ? byPayment.data : []).map((r) => ({
    type: PAYMENT_LABELS[N(r.payment_type)] ?? `Type ${N(r.payment_type)}`,
    trips: N(r.trips),
    avg_tip: N(r.avg_tip),
  }));

  return (
    <div className="p-6" style={{ background: "#f8f8f8", minHeight: "100vh" }}>
      <h1 className="text-2xl font-semibold mb-1" style={{ color: "#231f20" }}>
        NYC Yellow Taxi
      </h1>
      <p className="text-sm mb-8" style={{ color: "#6a6a6a" }}>
        November 2022 · Yellow Cab trips
      </p>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-8 mb-10">
        <div>
          {summary.isLoading ? (
            <div className="h-12 w-28 bg-gray-200 animate-pulse rounded" />
          ) : (
            <p className="text-4xl font-bold" style={{ color: "#231f20" }}>
              {(N(summaryRow?.total_trips) / 1_000_000).toFixed(2)}M
            </p>
          )}
          <p className="text-sm mt-2" style={{ color: "#6a6a6a" }}>Total Trips</p>
        </div>
        <div>
          {summary.isLoading ? (
            <div className="h-12 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            <p className="text-4xl font-bold" style={{ color: "#231f20" }}>
              ${N(summaryRow?.avg_fare).toFixed(2)}
            </p>
          )}
          <p className="text-sm mt-2" style={{ color: "#6a6a6a" }}>Avg Fare</p>
        </div>
        <div>
          {summary.isLoading ? (
            <div className="h-12 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            <p className="text-4xl font-bold" style={{ color: "#231f20" }}>
              {N(summaryRow?.avg_distance).toFixed(1)} mi
            </p>
          )}
          <p className="text-sm mt-2" style={{ color: "#6a6a6a" }}>Avg Distance</p>
        </div>
        <div>
          {summary.isLoading ? (
            <div className="h-12 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            <p className="text-4xl font-bold" style={{ color: "#231f20" }}>
              ${N(summaryRow?.avg_tip).toFixed(2)}
            </p>
          )}
          <p className="text-sm mt-2" style={{ color: "#6a6a6a" }}>Avg Tip</p>
        </div>
      </div>

      {/* Hourly demand */}
      <h2 className="text-base font-semibold mb-3" style={{ color: "#231f20" }}>
        Trips by Hour of Day
      </h2>
      {hourly.isLoading ? (
        <div className="bg-gray-100 animate-pulse rounded mb-10" style={{ height: 220 }} />
      ) : (
        <div className="mb-10">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hourlyData} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis
                dataKey="hour"
                fontSize={10}
                tick={{ fill: "#6a6a6a" }}
                interval={2}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                fontSize={10}
                tick={{ fill: "#6a6a6a" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(v: number) => [v.toLocaleString(), "Trips"]}
                labelFormatter={(l) => `Hour: ${l}`}
              />
              <Bar dataKey="trips" fill="#0777b3" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Payment breakdown */}
      <h2 className="text-base font-semibold mb-3" style={{ color: "#231f20" }}>
        Payment Method Breakdown
      </h2>
      {byPayment.isLoading ? (
        <div className="bg-gray-100 animate-pulse rounded" style={{ height: 160 }} />
      ) : (
        <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
              <th className="text-left py-2 font-medium" style={{ color: "#6a6a6a" }}>Payment</th>
              <th className="text-right py-2 font-medium" style={{ color: "#6a6a6a" }}>Trips</th>
              <th className="text-right py-2 font-medium" style={{ color: "#6a6a6a" }}>Avg Tip</th>
            </tr>
          </thead>
          <tbody>
            {paymentData.map((row) => (
              <tr key={row.type} style={{ borderBottom: "1px solid #f3f4f6" }}>
                <td className="py-2" style={{ color: "#231f20" }}>{row.type}</td>
                <td className="text-right py-2" style={{ color: "#231f20" }}>
                  {row.trips.toLocaleString()}
                </td>
                <td className="text-right py-2" style={{ color: "#231f20" }}>
                  ${row.avg_tip.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
