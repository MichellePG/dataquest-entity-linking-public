export function preprocessUrl(url: string) {
  // Remove any query parameters

  const queryIndex = url.indexOf("?")

  if (queryIndex > -1) {
    url = url.slice(0, queryIndex)
  }

  // remove protocol

  let processedURL = url.replace(/^https?:\/\//, "")

  // remove www if present

  processedURL = processedURL.replace(/^www\./, "")

  return processedURL
}

export function extractQID(url: string) {
  let testURL: URL
  try {
    testURL = new URL(url)
  } catch (error) {
    return null
  }

  const pathNames = testURL.pathname.split("/")
  const entity = pathNames.pop()

  return entity
}
