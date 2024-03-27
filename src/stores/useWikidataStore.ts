import { create } from "zustand"

import { type WikidataItem } from "~types/types"

interface WikidataStore {
  data: WikidataItem[]
  setData: (data: WikidataItem[]) => void
}

const useWikidataStore = create<WikidataStore>((set) => ({
  data: [],
  setData: (data) => set({ data })
}))

export default useWikidataStore
