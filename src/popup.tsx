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
        setCurrentURL(tabs[0]?.url || "No active tab")
      })
    }
    getCurrentTabURL()
  }, [])

  return (
    <div className="flex flex-col items-center justify-start h-auto w-96 bg-slate-900 p-4 shadow-lg border border-gray-700">
      <div className="mt-4 w-full">
        <TitleCard title={"Wikidata Web Navigation"} />
      </div>
      <div className="mt-4 w-full">
        <CurrentUrl pageURL={currentURL} />
      </div>
      <div className="w-full">
        <OfficialWebsiteDisplay pageURL={currentURL} />
      </div>
      <div className="w-full">
        <EntityDisplay pageURL={currentURL} />
      </div>
      <div className="mt-4 w-full overflow-auto max-h-60">
        <pre className="whitespace-pre-wrap break-words text-xs">
          Data from Zustand
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>
  )
}

export default IndexPopup
