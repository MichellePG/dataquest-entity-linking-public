import type { LinkedEntity } from "~types/entityLinking"

const isWordCharacter = (character: string): boolean =>
  /[\p{L}\p{N}\p{M}]/u.test(character)

export const hasValidMentionBoundaries = (
  text: string,
  entity: LinkedEntity
): boolean => {
  const { start, end } = entity

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end <= start ||
    end > text.length
  ) {
    return false
  }

  const before =
    start > 0
      ? Array.from(text.slice(0, start)).at(-1) ?? ""
      : ""

  const after =
    end < text.length
      ? Array.from(text.slice(end))[0] ?? ""
      : ""

  return !isWordCharacter(before) && !isWordCharacter(after)
}
