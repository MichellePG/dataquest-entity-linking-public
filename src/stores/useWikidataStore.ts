import { create } from "zustand"

import { type WikidataItem } from "~types/types"

interface WikidataStore {
  entityData: WikidataItem[]
  officialWebsiteData: WikidataItem[]
  setEntityData: (data: WikidataItem[]) => void
  setOfficialWebsiteData: (data: WikidataItem[]) => void
}

const useWikidataStore = create<WikidataStore>((set) => ({
  entityData: [],
  officialWebsiteData: [],
  setEntityData: (data) => set({ entityData: data }),
  setOfficialWebsiteData: (data) => set({ officialWebsiteData: data })
}))

export default useWikidataStore
