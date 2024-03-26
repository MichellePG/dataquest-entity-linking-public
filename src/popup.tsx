import { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import CurrentUrl from "~components/CurrentUrl"
import EntityDisplay from "~components/EntityDisplay"
import OfficialWebsiteDisplay from "~components/OfficialWebsiteDisplay"
import TitleCard from "~components/TitleCard"

import "~style.css"

function IndexPopup() {
  const storage = new Storage({ area: "local" })

  const [currentURL, setCurrentURL] = useState("")
  const [data, setData] = useState(null)

  useEffect(() => {
    const getCurrentTabURL = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        // Set the URL of the active tab to the state
        setCurrentURL(tabs[0]?.url || "No active tab")
      })

      // Get the data from the storage and set it to the state

      storage.get("wikidata-iri").then((data) => {
        setData(data)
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
        <OfficialWebsiteDisplay pageURL={currentURL} />
      </div>
      <div>
        <EntityDisplay pageURL={currentURL} />
      </div>
      <div>Data from local storage: {JSON.stringify(data)}</div>
    </div>
  )
}

export default IndexPopup
