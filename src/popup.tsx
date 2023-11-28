import { useEffect, useState } from "react"

import CurrentUrl from "~components/CurrentUrl"
import TitleCard from "~components/TitleCard"
import WikidataFetcher from "~components/WikidataFetcher"

import "~style.css"

function IndexPopup() {
  const [currentURL, setCurrentURL] = useState("")

  useEffect(() => {
    const getCurrentTabURL = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        // Set the URL of the active tab to the state
        setCurrentURL(tabs[0]?.url || "No active tab")
      })
    }
    getCurrentTabURL()
  }, [])

  return (
    <div className="flex flex-col items-center justify-start h-60 w-80">
      <div className="mt-4">
        <TitleCard title={"Wikidata Web Navigation"} />
      </div>
      <div className="mt-4">
        <CurrentUrl pageURL={currentURL} />
      </div>
      <div>
        <WikidataFetcher pageURL={currentURL} />
      </div>
    </div>
  )
}

export default IndexPopup
