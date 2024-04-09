import wikidataIcon from "data-base64:assets/wikidata-logo.png"
import React from "react"

const TitleCard = ({ title }) => {
  return (
    <div className="bg-gray-900 w-full border border-gray-800 p-4 flex items-center justify-center">
      <div className="flex items-center justify-center">
        <img src={wikidataIcon} className="w-8 h-8" alt="Wikidata icon" />
        <p className="text-lg font-bold text-white ml-2">{title}</p>
      </div>
    </div>
  )
}

export default TitleCard
