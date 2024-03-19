export function preprocessUrl(url: string) {
  // remove protocol

  let processedURL = url.replace(/^https?:\/\//, "")

  // remove www if present

  processedURL = processedURL.replace(/^www\./, "")

  return processedURL
}
