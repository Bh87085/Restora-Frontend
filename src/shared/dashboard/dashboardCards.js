// Turns the answer of GET /admin/dashboard into the cards the screen shows.
// Pure function, no React, so it can be tested. The server does all the counting.

export const formatRupees = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

export function dashboardGroups(data) {
  return [
    {
      title: "Today",
      cards: [
        { key: "orders_today", label: "Orders placed", value: data.orders_today },
        { key: "revenue_today", label: "Revenue (paid)", value: formatRupees(data.revenue_today) },
        { key: "completed_today", label: "Completed", value: data.completed_today },
        { key: "cancelled_today", label: "Cancelled", value: data.cancelled_today },
      ],
    },
    {
      title: "Right now",
      cards: [
        // A waiting order is the one the admin may need to act on.
        { key: "pending", label: "Waiting for a waiter", value: data.pending, warn: data.pending > 0 },
        // Waited longer than the limit with no waiter: the admin may need to step in.
        {
          key: "stuck_placed",
          label: `Waiting over ${data.stuck_after_minutes} min`,
          value: data.stuck_placed,
          warn: data.stuck_placed > 0,
        },
        { key: "in_preparation", label: "In preparation", value: data.in_preparation },
      ],
    },
    {
      title: "Staff on the system",
      cards: [
        { key: "active_waiters", label: "Active waiters", value: data.active_waiters },
        { key: "active_kitchen", label: "Active kitchen staff", value: data.active_kitchen },
      ],
    },
  ];
}
