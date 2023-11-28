import React, { useEffect, useState } from "react"

import WikidataFetcher from "./WikidataFetcher"

const CurrentUrl = () => {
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
    <div className="bg-teal-500 rounded-lg p-4 flex flex-col items-center justify-center">
      <p className="text-lg font-bold text-white">Current URL:</p>
      <p className="text-base font-bold text-white">{currentURL}</p>
      <div className="mt-4">
        <WikidataFetcher pageURL={currentURL} />
      </div>
    </div>
  )
}

export default CurrentUrl
