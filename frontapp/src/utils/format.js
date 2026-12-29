/** Indian-rupee style number grouping, e.g. 125000 -> "1,25,000". */
export const inr = (value) => Number(value || 0).toLocaleString("en-IN");

export const formatDateTime = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
