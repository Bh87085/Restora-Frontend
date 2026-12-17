// What the customer reads for each order status (the backend sends the raw value).
// "Order received" appears only once the waiter has sent the order to the kitchen. While a
// waiter has merely taken it, the customer still reads "Order placed".
export const STATUS_LABEL = {
  PLACED: "Order placed",
  ACCEPTED_BY_WAITER: "Order placed",
  SENT_TO_KITCHEN: "Order received",
  ACCEPTED_BY_KITCHEN: "Order received",
  IN_PROGRESS: "In progress",
  READY: "Ready",
  SERVED: "Served",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const statusLabel = (status) => STATUS_LABEL[status] ?? status;

export const formatTime = (iso) =>
  new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
