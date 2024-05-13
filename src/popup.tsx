import { useEffect, useState } from "react"

import EntityDisplay from "~components/EntityDisplay"
import InfoCard from "~components/InfoCard"
import OfficialWebsiteDisplay from "~components/OfficialWebsiteDisplay"
import Tab from "~components/Tab"
import Tabs from "~components/Tabs"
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
    <div className="flex flex-col items-center justify-start h-auto w-[600px]">
      <TitleCard title={"Wikidata Web Navigation"} />
      <div className="w-full">
        <OfficialWebsiteDisplay pageURL={currentURL} />
      </div>
      <div className="w-full">
        <Tabs>
          <Tab label="Entity">
            <EntityDisplay pageURL={currentURL} />
          </Tab>
          <Tab label="Info">
            <InfoCard iri={data[0]?.iri} />
          </Tab>
        </Tabs>
      </div>
    </div>
  )
}

export default IndexPopup
