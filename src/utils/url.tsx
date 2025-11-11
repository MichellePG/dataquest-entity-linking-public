export function preprocessUrl(url: string) {
  // special case for bbc.com, should be treated as bbc.co.uk

  if (url.includes("bbc.com")) {
    url = url.replace("bbc.com", "bbc.co.uk")
  }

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

export function getPrefix(rawUrl: string): string {
  try {
    // Ensure scheme exists so URL parsing is consistent
    let u = rawUrl
    if (!/^https?:\/\//i.test(u)) u = "https://" + u
    const parsed = new URL(u)
    const parts = parsed.hostname.split(".")

    const secondLevelDomains = new Set([
      "co.uk",
      "com.au",
      "gov.uk",
      "ac.uk",
      "org.uk",
      "co.il",
      "co.nz",
      "com.ar"
    ])

    if (
      parts.length >= 3 &&
      secondLevelDomains.has(
        `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
      )
    ) {
      return `${parts[parts.length - 3]}.${parts[parts.length - 2]}.${
        parts[parts.length - 1]
      }`
    } else if (parts.length >= 2) {
      return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
    } else {
      return "other"
    }
  } catch {
    return "other"
  }
}
