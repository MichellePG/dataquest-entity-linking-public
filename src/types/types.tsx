import React, { type ReactNode } from "react"

export interface WikidataItem {
  iri: string
  iriLabel: string
  property?: string
}

export interface TabProps {
  label: string
  children: ReactNode
}

export interface TabsProps {
  children: React.ReactElement<TabProps>[]
  preferredTab?: string
}
