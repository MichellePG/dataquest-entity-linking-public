import { useEffect, useState } from "react"

import { type TabsProps } from "~types/types"

const Tabs = ({ children, preferredTab }: TabsProps) => {
  const [activeTab, setActiveTab] = useState(
    preferredTab ?? children[0].props.label
  )
  const [manuallySelected, setManuallySelected] = useState(false)

  useEffect(() => {
    if (!manuallySelected && preferredTab) {
      setActiveTab(preferredTab)
    }
  }, [preferredTab, manuallySelected])

  const handleClick = (label: string) => {
    setManuallySelected(true)
    setActiveTab(label)
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-center space-x-4 mt-2 mb-2">
        {children.map((child) => (
          <button
            key={child.props.label}
            onClick={() => handleClick(child.props.label)}
            className={`${
              activeTab === child.props.label
                ? "bg-wikidata-blue text-white"
                : "bg-gray-200 text-gray-800"
            } px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500`}>
            {child.props.label}
          </button>
        ))}
      </div>
      <div className="w-full">
        {children.find((child) => child.props.label === activeTab)}
      </div>
    </div>
  )
}

export default Tabs
