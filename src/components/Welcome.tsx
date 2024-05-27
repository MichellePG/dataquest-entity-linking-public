import React from "react"

const Welcome = () => {
  return (
    <div className="bg-blue-100 p-5 rounded-lg shadow-md max-w-lg mx-auto mt-10 text-center">
      <h1 className="text-2xl font-bold text-blue-800">Welcome!</h1>
      <p className="text-blue-700 mt-4">
        Explore how websites connect to Wikidata entities. 🔍✨
      </p>
      <div className="mt-6 p-4 bg-white rounded-lg shadow">
        <h2 className="text-xl text-blue-800">Try out some links</h2>
        <ul className="list-disc list-inside text-blue-700 mt-2">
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
      </div>
    </div>
  )
}

export default Welcome
