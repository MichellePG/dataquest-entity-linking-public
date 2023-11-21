import CurrentUrl from "~components/CurrentUrl"
import TitleCard from "~components/TitleCard"

import "~style.css"

function IndexPopup() {
  return (
    <div className="flex flex-col items-center justify-start h-60 w-80">
      <div className="mt-4">
        <TitleCard title={"Wikidata Web Navigation"} />
      </div>
      <div className="mt-4">
        <CurrentUrl />
      </div>
    </div>
  )
}

export default IndexPopup
