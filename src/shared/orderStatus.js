// What the customer reads for each order status (the backend sends the raw value).
export const STATUS_LABEL = {
  PLACED: "Order received",
  ACCEPTED_BY_WAITER: "Confirmed by your waiter",
  SENT_TO_KITCHEN: "Sent to the kitchen",
  ACCEPTED_BY_KITCHEN: "Kitchen has your order",
  IN_PROGRESS: "Being prepared",
  READY: "Ready",
  SERVED: "Served",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const statusLabel = (status) => STATUS_LABEL[status] ?? status;

export const formatTime = (iso) =>
  new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
