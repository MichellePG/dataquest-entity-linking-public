import { useEffect, useState } from "react"

import CurrentUrl from "~components/CurrentUrl"
import EntityDisplay from "~components/EntityDisplay"
import OfficialWebsiteDisplay from "~components/OfficialWebsiteDisplay"
import TitleCard from "~components/TitleCard"

import "~style.css"

import useWikidataStore from "~stores/useWikidataStore"

function IndexPopup() {
  const [currentURL, setCurrentURL] = useState("")
  const { data } = useWikidataStore()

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
    <div className="flex flex-col items-center justify-start h-auto w-96">
      <div className="mt-4">
        <TitleCard title={"Wikidata Web Navzxcczxigation"} />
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
      <div className="mt-4 w-full overflow-auto">
        <pre className="whitespace-pre-wrap break-words">
          Data from Zustand
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>
  )
}

export default IndexPopup
