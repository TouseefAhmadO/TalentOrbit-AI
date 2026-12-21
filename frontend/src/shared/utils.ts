export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please retry.";
}
export function formValues(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form));
}
export function upsertById<T extends { id: number }>(rows: T[], item: T) {
  return [item, ...rows.filter((row) => row.id !== item.id)];
}
