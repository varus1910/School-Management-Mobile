/** API lúc trả mảng, lúc trả { items } */
export function asList<T>(value: T[] | { items?: T[] } | null | undefined): T[] {
  return Array.isArray(value) ? value : (value?.items ?? []);
}
