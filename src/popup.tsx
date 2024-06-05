import { useEffect, useState } from "react"

import EntityDisplay from "~components/EntityDisplay"
import InfoCard from "~components/InfoCard"
import OfficialWebsiteDisplay from "~components/OfficialWebsiteDisplay"
import Tab from "~components/Tab"
import Tabs from "~components/Tabs"
import TitleCard from "~components/TitleCard"

import "~style.css"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import ExternalLinks from "~components/ExternalLinks"
import PropertyDisplay from "~components/PropertyDisplay"
import SimilarEntities from "~components/SimilarEntities"
import Welcome from "~components/Welcome"
import WikiSiteLinks from "~components/WikiSiteLinks"
import useWikidataStore from "~stores/useWikidataStore"
import type { WikidataItem } from "~types/types"

function IndexPopup() {
  const queryClient = new QueryClient()

  const [currentURL, setCurrentURL] = useState("")
  const { entityData, officialWebsiteData } = useWikidataStore()
  let data: WikidataItem[] = []

  if (entityData.length > 0) {
    data = entityData
  } else if (officialWebsiteData.length > 0) {
    data = officialWebsiteData
  } else {
    data = []
  }

  useEffect(() => {
    const getCurrentTabURL = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        setCurrentURL(tabs[0]?.url || "No active tab")
      })
    }
    getCurrentTabURL()
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex flex-col items-center justify-start h-auto w-[600px]">
        <TitleCard title={"Wikidata Web Navigation"} />
        {currentURL === "No active tab" ? (
          <div className="w-full py-4">
            <Welcome />
          </div>
        ) : (
          <div className="w-full">
            <Tabs>
              <Tab label="Entity">
                <EntityDisplay pageURL={currentURL} />
                <OfficialWebsiteDisplay pageURL={currentURL} />
              </Tab>
              <Tab label="Info">
                <div className="w-full">
                  <InfoCard iri={data[0]?.iri} />
                  <PropertyDisplay
                    iri={data[0]?.iri}
                    property={data[0]?.property}
                  />
                </div>
              </Tab>
              <Tab label="Navigation">
                <WikiSiteLinks iri={data[0]?.iri} />
                <ExternalLinks iri={data[0]?.iri} />
              </Tab>
              <Tab label="Similar">
                <SimilarEntities iri={data[0]?.iri} />
              </Tab>
            </Tabs>
          </div>
        )}
      </div>
    </QueryClientProvider>
  )
}

export default IndexPopup
