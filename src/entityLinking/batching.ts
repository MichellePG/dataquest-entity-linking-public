export type TextBatch = {
  text: string
  start: number
  end: number
}

export const splitTextIntoBatches = (
  paragraphs: string[],
  targetSize = 7500,
  separator = "\n\n"
): TextBatch[] => {
  if (!Number.isInteger(targetSize) || targetSize <= 0) {
    throw new Error("Batch target size must be a positive integer")
  }

  const fullText = paragraphs.join(separator)
  const batches: TextBatch[] = []

  let offset = 0
  let currentStart: number | null = null
  let currentEnd = 0

  for (const paragraph of paragraphs) {
    const start = offset
    const end = start + paragraph.length
    offset = end + separator.length

    if (paragraph.length === 0) {
      continue
    }

    if (currentStart === null) {
      currentStart = start
      currentEnd = end
      continue
    }

    if (end - currentStart <= targetSize) {
      currentEnd = end
      continue
    }

    batches.push({
      start: currentStart,
      end: currentEnd,
      text: fullText.slice(currentStart, currentEnd)
    })

    currentStart = start
    currentEnd = end
  }

  if (currentStart !== null) {
    batches.push({
      start: currentStart,
      end: currentEnd,
      text: fullText.slice(currentStart, currentEnd)
    })
  }

  return batches
}
