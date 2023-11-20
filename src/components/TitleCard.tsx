import React from "react"

const TitleCard = ({ title }) => {
  return (
    <div className="bg-blue-500 rounded-lg p-4 flex items-center justify-center">
      <p className="text-lg font-bold text-white">{title}</p>
    </div>
  )
}

export default TitleCard
