// Only coverage metadata may be imported by client components.
export function bankLimit(subject: string) {
  if (subject === "core_maths") return 40;
  return [
    "int_science",
    "computing",
    "ict",
    "t_it",
    "english",
    "social",
    "t_electrical",
    "t_electronics",
    "electrical_electronic",
  ].includes(subject)
    ? 12
    : 0;
}
