import React from "react"

const CurrentUrl = ({ pageURL }) => {
  return (
    <div className="bg-teal-500 rounded-lg p-4 flex flex-col items-center justify-center">
      <p className="text-lg font-bold text-white">Current URL:</p>
      <p className="text-base font-bold text-white">{pageURL}</p>
    </div>
  )
}

export default CurrentUrl
