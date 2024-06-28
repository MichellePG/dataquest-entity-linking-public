import { IconExternalLink } from "@tabler/icons-react"

const ExternalLinkItem = ({ item, isFavorite, toggleFavorite }) => {
  return (
    <div className="flex flex-row justify-between items-center border-b pb-2">
      <div className="text-lg font-semibold flex items-center">
        <button onClick={() => toggleFavorite(item.property)} className="mr-2">
          {isFavorite ? "★" : "☆"}
        </button>
        {item.property}
        {item.iconurl && (
          <img src={item.iconurl} alt="Icon" className="w-6 h-6 mx-2" />
        )}
      </div>
      <div>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="text-blue-500 hover:text-blue-700 flex items-center space-x-1">
          <span>{item.valueuri}</span>
          <IconExternalLink size={16} />
        </a>
      </div>
    </div>
  )
}

export default ExternalLinkItem
