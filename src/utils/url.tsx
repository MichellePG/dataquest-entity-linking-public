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

/**
 * Extract raw IDs from a URL using formatter URL patterns
 * Replicates the SPARQL logic for matching URLs and extracting IDs
 *
 * @param inputUrl - The preprocessed URL (without protocol/www)
 * @param formatterUrls - Array of [propertyIRI, formatterURL] tuples
 * @returns Array of {property, rawId} matches
 */
export function extractRawIdsFromUrl(
  inputUrl: string,
  formatterUrls: Array<[string, string]>
): Array<{ property: string; rawId: string }> {
  const matches: Array<{ property: string; rawId: string }> = []

  for (const [property, formatterRaw] of formatterUrls) {
    // Strip protocol and www from formatter URL (same as SPARQL REPLACE)
    const formatterUrl = formatterRaw.replace(/^https?:\/\/(?:www\.)?/i, "")

    // Extract prefix (before $1) and suffix (after $1)
    const dollarIndex = formatterUrl.indexOf("$1")
    if (dollarIndex === -1) continue // Skip if no $1 placeholder

    const formatterPrefix = formatterUrl.substring(0, dollarIndex)
    const formatterSuffix = formatterUrl.substring(dollarIndex + 2) // +2 to skip "$1"

    // Check if input URL matches this formatter pattern
    if (inputUrl.startsWith(formatterPrefix) && inputUrl.endsWith(formatterSuffix)) {
      // Extract the raw ID (the part between prefix and suffix)
      const rawId = inputUrl.substring(
        formatterPrefix.length,
        inputUrl.length - formatterSuffix.length
      )

      matches.push({ property, rawId })
    }
  }

  return matches
}
