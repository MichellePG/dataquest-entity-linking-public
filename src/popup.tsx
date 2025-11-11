import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import ExternalLinks from "~components/ExternalLinks"
import InfoCard from "~components/InfoCard"
import LoadingSpinner from "~components/LoadingSpinner"
import PropertyDisplay from "~components/PropertyDisplay"
import SimilarEntities from "~components/SimilarEntities"
import Tab from "~components/Tab"
import Tabs from "~components/Tabs"
import TitleCard from "~components/TitleCard"
import Welcome from "~components/Welcome"
import WikiSiteLinks from "~components/WikiSiteLinks"
import useOfficialWebsite from "~hooks/useOfficialWebsite" // Assuming your hook is in the hooks folder
import useWikidata from "~hooks/useWikidata" // Assuming your hook is in the hooks folder

import "~style.css"

const queryClient = new QueryClient()

function IndexPopup() {
  const [currentURL, setCurrentURL] = useState("")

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
        <TitleCard title={"DataQuest"} />
        {currentURL === "No active tab" ? (
          <div className="w-full py-4">
            <Welcome />
          </div>
        ) : (
          <Content currentURL={currentURL} />
        )}
      </div>
    </QueryClientProvider>
  )
}

function Content({ currentURL }) {
  const { data, error, isLoading } = useWikidata(currentURL)
  const {
    officialWebsiteData: websiteData,
    loading: websiteLoading,
    error: websiteError
  } = useOfficialWebsite(currentURL)

  // Prioritize the data: useWikidata > useOfficialWebsite
  const finalData =
    data?.results?.bindings.length > 0
      ? data.results.bindings.map((item) => ({
          iri: item.entity.value,
          iriLabel: item.entityLabel.value,
          property: item.property.value
        }))
      : websiteData.length > 0
      ? websiteData
      : []

  if (isLoading || websiteLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || websiteError) {
    return (
      <div className="error-message">
        {`Failed to fetch data: ${
          error instanceof Error ? error.message : websiteError
        }`}
      </div>
    )
  }

  const iri = finalData[0]?.iri
  const prop = finalData[0]?.property

  return (
    <div className="w-full">
      <Tabs>
        <Tab label="Info">
          <div className="w-full">
            {finalData.length > 0 && (
              <>
                <InfoCard iri={iri} />
                <PropertyDisplay iri={iri} property={prop} />
              </>
            )}
          </div>
        </Tab>
        <Tab label="Navigation">
          {finalData.length > 0 && (
            <>
              <WikiSiteLinks iri={iri} />
              <ExternalLinks iri={iri} />
            </>
          )}
        </Tab>
        <Tab label="Similar">
          {finalData.length > 0 && <SimilarEntities iri={iri} />}
        </Tab>
      </Tabs>
    </div>
  )
}

export default IndexPopup
