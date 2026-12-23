export function responseKey(status: string) {
  switch (status) {
    case "confirmed":
    case "pending":
    case "reserve":
      return status;
    case "refused":
    case "unavailable":
    case "rejected":
      return "refused";
    case "cancelled":
    case "canceled":
      return "cancelled";
    default:
      return "unknown";
  }
}

export function summarizeResponses(history: readonly { status: string }[]) {
  const counts = {
    confirmed: 0,
    refused: 0,
    reserve: 0,
    pending: 0,
    cancelled: 0,
    unknown: 0,
  };
  for (const item of history) counts[responseKey(item.status)]++;
  const total =
    counts.confirmed + counts.refused + counts.reserve + counts.pending;
  const rate = total ? Math.round((counts.confirmed / total) * 100) : null;
  return { counts, total, rate };
}
