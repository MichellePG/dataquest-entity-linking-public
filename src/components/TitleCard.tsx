import React from "react"

const TitleCard = ({ title }) => {
  return (
    <div className="bg-gray-900 w-full border border-gray-800 p-4 flex items-center justify-center">
      <p className="text-lg font-bold text-white">{title}</p>
    </div>
  )
}

export default TitleCard
