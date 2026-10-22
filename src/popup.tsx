import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import EntityLinkingPanel from "~components/EntityLinkingPanel"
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

  const iri = finalData[0]?.iri
  const prop = finalData[0]?.property

  const isSearching = isLoading || websiteLoading

  const hasMainEntity = finalData.length > 0

  const preferredTab =
    !isSearching && !hasMainEntity ? "Entity Linking" : "Info"

  return (
    <div className="w-full">
      <Tabs preferredTab={preferredTab}>
        <Tab label="Info">
          <div className="w-full">
            {(isLoading || websiteLoading) && (
              <div className="flex justify-center items-center h-32">
                <LoadingSpinner />
              </div>
            )}

            {!isLoading && !websiteLoading && (error || websiteError) && (
              <p className="p-4 text-red-700">
                Unable to retrieve page entity information.
              </p>
            )}

            {!isLoading &&
              !websiteLoading &&
              !error &&
              !websiteError &&
              finalData.length === 0 && (
                <div className="p-4 space-y-2">
                  <p className="text-gray-700">
                    No main Wikidata entity was identified for this page.
                  </p>
                  <p className="text-sm text-gray-600">
                    You can still use the Entity Linking tab to identify
                    entities mentioned in the page text.
                  </p>
                </div>
              )}

            {!isLoading &&
              !websiteLoading &&
              !error &&
              !websiteError &&
              finalData.length > 0 && (
                <>
                  <InfoCard iri={iri} />
                  <PropertyDisplay iri={iri} property={prop} />
                </>
              )}
          </div>
        </Tab>
        <Tab label="Navigation">
          {hasMainEntity ? (
            <>
              <WikiSiteLinks iri={iri} />
              <ExternalLinks iri={iri} />
            </>
          ) : (
            <p className="p-4 text-gray-700">
              Navigation is unavailable because no main Wikidata entity was
              identified for this page.
            </p>
          )}
        </Tab>
        <Tab label="Similar">
          {hasMainEntity ? (
            <SimilarEntities iri={iri} />
          ) : (
            <p className="p-4 text-gray-700">
              Similar entities are unavailable because no main Wikidata entity
              was identified for this page.
            </p>
          )}
        </Tab>
        <Tab label="Entity Linking">
          <EntityLinkingPanel />
        </Tab>
      </Tabs>
    </div>
  )
}

export default IndexPopup
