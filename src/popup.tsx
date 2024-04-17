import { useEffect, useState } from "react"

import CurrentUrl from "~components/CurrentUrl"
import EntityDisplay from "~components/EntityDisplay"
import InfoCard from "~components/InfoCard"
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
    <div className="flex flex-col items-center justify-start h-auto w-96 shadow-lg border border-gray-700">
      <TitleCard title={"Wikidata Web Navigation"} />
      <div className="mt-4 w-full">
        <CurrentUrl pageURL={currentURL} />
      </div>
      <div className="w-full">
        <OfficialWebsiteDisplay pageURL={currentURL} />
      </div>
      <div className="w-full">
        <EntityDisplay pageURL={currentURL} />
      </div>
      <div className="w-full">
        <InfoCard iri={data[0]?.iri} />
      </div>
    </div>
  )
}

export default IndexPopup
