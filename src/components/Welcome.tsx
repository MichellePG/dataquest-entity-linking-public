import React, { useState } from "react"

const Welcome = () => {
  const [isInstructionsOpen, setInstructionsOpen] = useState(false)
  const [isOverviewOpen, setOverviewOpen] = useState(false)
  const [isLinksOpen, setLinksOpen] = useState(false)
  const [isPrivacyOpen, setPrivacyOpen] = useState(false)

  return (
    <div className="bg-blue-100 p-5 rounded-lg shadow-md max-w-lg mx-auto mt-10 text-center">
      <h1 className="text-2xl font-bold text-blue-800">
        Welcome to DataQuest!
      </h1>

      <p className="text-blue-700 mt-4">
        Explore how webpages connect to Wikidata and discover entities
        mentioned in their text.
      </p>

      <p className="text-blue-700 mt-3 text-sm">
        DataQuest offers two independent features: exploring a webpage's
        main entity and annotating entities mentioned in its text.
      </p>

      {/* Instructions */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <button
          type="button"
          className="w-full text-xl text-blue-800 font-medium"
          onClick={() => setInstructionsOpen(!isInstructionsOpen)}
          aria-expanded={isInstructionsOpen}>
          How to use DataQuest
        </button>

        {isInstructionsOpen && (
          <div className="p-2 text-left text-blue-700 space-y-3">
            <p>
              1. Visit a supported webpage and click the DataQuest
              extension icon.
            </p>
            <p>
              2. Explore the webpage's main Wikidata entity using Info,
              Navigation, and Similar, when available.
            </p>
            <p>
              3. Open Annotations and click Process page to identify
              entities mentioned in the webpage's text.
            </p>
            <p>
              4. Hover over highlighted mentions to explore their
              Wikidata information.
            </p>
            <p className="text-sm">
              Annotations can work even when DataQuest cannot identify
              the webpage's main entity.
            </p>
          </div>
        )}
      </div>

      {/* Sections overview */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <button
          type="button"
          className="w-full text-xl text-blue-800 font-medium"
          onClick={() => setOverviewOpen(!isOverviewOpen)}
          aria-expanded={isOverviewOpen}>
          Extension Sections Overview
        </button>

        {isOverviewOpen && (
          <ul className="list-disc list-inside text-blue-700 mt-2 p-2 text-left space-y-2">
            <li>
              <strong>Info:</strong> Information about the main Wikidata
              entity associated with the webpage.
            </li>
            <li>
              <strong>Navigation:</strong> Links to other websites
              associated with that entity.
            </li>
            <li>
              <strong>Similar:</strong> Related Wikidata entities,
              when available.
            </li>
            <li>
              <strong>Annotations:</strong> Entities identified in
              the webpage's text, highlighted directly on the page.
            </li>
          </ul>
        )}
      </div>

      {/* Advanced options and privacy */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <button
          type="button"
          className="w-full text-xl text-blue-800 font-medium"
          onClick={() => setPrivacyOpen(!isPrivacyOpen)}
          aria-expanded={isPrivacyOpen}>
          Annotations and privacy
        </button>

        {isPrivacyOpen && (
          <div className="p-2 text-left space-y-3">
            <p className="text-blue-700">
              Text annotation is optional. When you click Process page,
              text extracted from the webpage's paragraphs is sent to
              a remote server for analysis.
            </p>
            <p className="text-blue-700">
              In Advanced options, you can choose the recognition provider
              and adjust the target batch size. The defaults are Combined
              and 8,000 characters.
            </p>
          </div>
        )}
      </div>

      {/* Example links */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <button
          type="button"
          className="w-full text-xl text-blue-800 font-medium"
          onClick={() => setLinksOpen(!isLinksOpen)}
          aria-expanded={isLinksOpen}>
          Try DataQuest
        </button>

        {isLinksOpen && (
          <ul className="list-disc list-inside text-blue-700 mt-2 p-2 text-left space-y-2">
            <li>
              <a
                href="https://www.imdb.com/title/tt2724064/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline">
                Sharknado (IMDb)
              </a>
            </li>
            <li>
              <a
                href="https://uchile.cl/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline">
                Universidad de Chile
              </a>
            </li>
            <li>
              <a
                href="https://store.steampowered.com/app/413150/Stardew_Valley/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline">
                Stardew Valley (Steam)
              </a>
            </li>
            <li>
              <a
                href="https://en.wikipedia.org/wiki/Alan_Turing"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline">
                Alan Turing (Wikipedia)
              </a>
            </li>
          </ul>
        )}
      </div>

    </div>
  )
}

export default Welcome
