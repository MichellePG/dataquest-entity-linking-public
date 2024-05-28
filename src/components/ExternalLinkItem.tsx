const ExternalLinkItem = ({ item, isFavorite, toggleFavorite }) => {
  return (
    <div className="flex flex-row justify-between items-center border-b pb-2">
      <div className="text-lg font-semibold flex items-center">
        {item.iconurl && (
          <img src={item.iconurl} alt="Icon" className="w-6 h-6 mr-2" />
        )}
        {item.property}
      </div>
      <div>
        <button onClick={() => toggleFavorite(item.property)} className="mr-2">
          {isFavorite ? "★" : "☆"}
        </button>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="text-blue-500 hover:text-blue-700 underline">
          {item.valueuri}
        </a>
      </div>
    </div>
  )
}

export default ExternalLinkItem
