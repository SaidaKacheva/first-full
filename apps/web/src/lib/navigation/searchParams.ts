/** A query parameter can repeat (`?next=a&next=b`); pages only ever use the first value. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
