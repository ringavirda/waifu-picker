export const hasStatus = (error: unknown, status: number): boolean =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  error.status === status;
