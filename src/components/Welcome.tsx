import React, { useState } from "react"

const Welcome = () => {
  const [isInstructionsOpen, setInstructionsOpen] = useState(false)
  const [isOverviewOpen, setOverviewOpen] = useState(false)
  const [isLinksOpen, setLinksOpen] = useState(false)

  return (
    <div className="bg-blue-100 p-5 rounded-lg shadow-md max-w-lg mx-auto mt-10 text-center">
      <h1 className="text-2xl font-bold text-blue-800">Welcome!</h1>
      <p className="text-blue-700 mt-4">
        Explore how websites connect to Wikidata entities. 🔍✨
      </p>

      {/* Instructional Info Card */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <h2
          className="text-xl text-blue-800 cursor-pointer"
          onClick={() => setInstructionsOpen(!isInstructionsOpen)}>
          How to use this extension
        </h2>
        {isInstructionsOpen && (
          <div className="p-2">
            <p className="text-blue-700 mt-2">
              To connect a website to its Wikidata entity, click the extension
              icon after navigating to a supported site. The extension will
              automatically detect and display linked data.
            </p>
            <p className="text-blue-700 mt-2">
              Use the displayed information to explore more about the entity,
              including related links and resources.
            </p>
          </div>
        )}
      </div>

      {/* Sections Overview Card */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <h2
          className="text-xl text-blue-800 cursor-pointer"
          onClick={() => setOverviewOpen(!isOverviewOpen)}>
          Extension Sections Overview
        </h2>
        {isOverviewOpen && (
          <ul className="list-disc list-inside text-blue-700 mt-2 p-2">
            <li>
              <strong>Entity:</strong> Displays the Wikidata entity linked to
              the current website.
            </li>
            <li>
              <strong>Info:</strong> Provides details about the entity and links
              to other related entities on the same site.
            </li>
            <li>
              <strong>Navigation:</strong> Offers external links to the same
              entity on different sites and allows favoriting of preferred
              sources.
            </li>
            <li>
              <strong>Similar:</strong> Attempts to find entities similar to the
              current one, if available.
            </li>
          </ul>
        )}
      </div>

      {/* Try Out Links Card */}
      <div className="mt-6 p-2 bg-white rounded-lg shadow">
        <h2
          className="text-xl text-blue-800 cursor-pointer"
          onClick={() => setLinksOpen(!isLinksOpen)}>
          Try out some links
        </h2>
        {isLinksOpen && (
          <ul className="list-disc list-inside text-blue-700 mt-2 p-2">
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
          </ul>
        )}
      </div>
    </div>
  )
}

export default Welcome
