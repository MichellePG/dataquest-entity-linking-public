export const formatSiteName = (url: string) => {
  const domain = new URL(url).hostname
  const domainParts = domain.split(".")
  const project = domainParts[1] // Get the subdomain part like 'en', 'commons', etc.

  const projectMap = {
    wikipedia: "Wikipedia",
    wikimedia: "Wikimedia Meta-Wiki",
    mediawiki: "MediaWiki",
    commons: "Wikimedia Commons",
    wiktionary: "Wiktionary",
    wikinews: "Wikinews",
    wikiquote: "Wikiquote",
    wikibooks: "Wikibooks",
    wikiversity: "Wikiversity",
    wikisource: "Wikisource",
    wikivoyage: "Wikivoyage",
    wikispecies: "Wikispecies",
    wikifunctions: "Wikifunctions"
  }

  return projectMap[project] || url // Default to the full URL if the project is not in the map
}
