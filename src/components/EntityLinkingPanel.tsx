import { useEffect, useState } from "react"

import type {
  EntityLinkingProgress,
  EntityLinkingProvider
} from "~types/entityLinking"

type PanelState =
  | EntityLinkingProgress["status"]
  | "checking"
  | "starting"
  | "unavailable"

const initialProgress: EntityLinkingProgress = {
  status: "idle",
  completedBatches: 0,
  totalBatches: 0,
  error: null,
  provider: null
}

const EntityLinkingPanel = () => {
  const [state, setState] = useState<PanelState>("checking")
  const [progress, setProgress] =
    useState<EntityLinkingProgress>(initialProgress)
  const [error, setError] = useState("")
  const [selectedProvider, setSelectedProvider] =
    useState<EntityLinkingProvider>("combined")

  const [selectedBatchSize, setSelectedBatchSize] = useState(7500)
  const [advancedOptionsOpen, setAdvancedOptionsOpen] = useState(false)

  useEffect(() => {
    let active = true

    const refreshStatus = async () => {
      try {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true
        })

        if (tab?.id === undefined) {
          throw new Error("No active tab found.")
        }

        const result = await chrome.tabs.sendMessage<
          { type: string },
          EntityLinkingProgress
        >(tab.id, { type: "entity-linking:get-status" })

        if (!active) return

        if (
          !result ||
          !["idle", "processing", "completed", "error"].includes(result.status)
        ) {
          throw new Error("Invalid processing status received.")
        }

        setProgress(result)
        setState(result.status)
        setError(result.error ?? "")

        if (result.provider !== null) {
          setSelectedProvider(result.provider)
        }
      } catch (err: unknown) {
        if (!active) return

        setState("unavailable")
        setError(
          "Annotations are not available on this page. " +
            "Try a supported article and reload it."
        )
      }
    }

    void refreshStatus()
    const interval = window.setInterval(() => {
      void refreshStatus()
    }, 1500)

    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  const processPage = async () => {
    setState("starting")
    setError("")

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })

      if (tab?.id === undefined) {
        throw new Error("No active tab found.")
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "entity-linking:process-page",
        provider: selectedProvider,
        batchSize: selectedBatchSize
      })

      if (response?.ok !== true) {
        throw new Error(
          response?.error ?? "The page did not confirm the request."
        )
      }

      setProgress({
        status: "processing",
        completedBatches: 0,
        totalBatches: 0,
        error: null,
        provider: selectedProvider
      })
      setState("processing")
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not start annotations."
      )
      setState("error")
    }
  }

  const hasPartialResults = progress.completedBatches > 0
  const canProcess =
    state === "idle" || state === "completed" || state === "error"

  const percentage =
    progress.totalBatches > 0
      ? Math.round((progress.completedBatches / progress.totalBatches) * 100)
      : 0

  return (
    <div className="w-full p-4 space-y-4">
      <h2 className="text-lg font-semibold">Annotations</h2>

      <p className="text-sm text-gray-700">
        Highlight entities mentioned in this page and explore their Wikidata
        information by hovering over the annotations.
      </p>

      <div className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
        Text from this page will be sent to the DataQuest server for analysis.
        Processing starts only when you select Process page.
      </div>

      <div className="rounded-lg border border-gray-300">
        <button
          type="button"
          onClick={() => setAdvancedOptionsOpen((open) => !open)}
          aria-expanded={advancedOptionsOpen}
          aria-controls="entity-linking-advanced-options"
          className="flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left">
          <div>
            <p className="text-sm font-medium text-gray-900">
              Advanced options
            </p>
            <p className="text-xs text-gray-600">
              Provider:{" "}
              {selectedProvider === "combined"
                ? "Combined"
                : selectedProvider === "refined"
                ? "ReFinED"
                : "OpenTapioca"}
            </p>
          </div>
          <span aria-hidden="true" className="text-gray-600">
            {advancedOptionsOpen ? "▲" : "▼"}
          </span>
        </button>
        {advancedOptionsOpen && (
          <div
            id="entity-linking-advanced-options"
            className="border-t border-gray-200 p-3">
            <div className="space-y-2">
              <label
                htmlFor="entity-linking-provider"
                className="block text-sm font-medium text-gray-700">
                Provider
              </label>
              <select
                id="entity-linking-provider"
                value={selectedProvider}
                onChange={(event) =>
                  setSelectedProvider(
                    event.target.value as EntityLinkingProvider
                  )
                }
                disabled={!canProcess}
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-900 disabled:opacity-50">
                <option value="combined">
                  Combined (ReFinED + OpenTapioca)
                </option>
                <option value="refined">ReFinED</option>
                <option value="opentapioca">OpenTapioca</option>
              </select>
            </div>

            <div className="mt-4 space-y-2">
              <label
                htmlFor="entity-linking-batch-size"
                className="block text-sm font-medium text-gray-700">
                Batch size
              </label>
              <select
                id="entity-linking-batch-size"
                value={selectedBatchSize}
                onChange={(event) =>
                  setSelectedBatchSize(Number(event.target.value))
                }
                disabled={!canProcess}
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-900 disabled:opacity-50">
                <option value={2500}>2,500 characters</option>
                <option value={5000}>5,000 characters</option>
                <option value={7500}>7,500 characters (default)</option>
                <option value={8000}>8,000 characters</option>
              </select>
              <p className="text-xs text-gray-600">
                Target characters per batch. Paragraphs are kept intact,
                so individual batches may exceed this value.
              </p>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={processPage}
        disabled={!canProcess}
        className="w-full rounded-lg bg-wikidata-blue px-4 py-2 text-white disabled:opacity-50">
        {state === "checking"
          ? "Checking page..."
          : state === "starting"
          ? "Starting..."
          : state === "processing"
          ? "Processing..."
          : state === "completed"
          ? "Reprocess page"
          : state === "error"
          ? "Retry processing"
          : "Process page"}
      </button>

      {state === "processing" && (
        <div className="space-y-2" role="status">
          <p className="text-sm text-gray-700">
            {progress.totalBatches > 0
              ? `Completed ${progress.completedBatches} of ${progress.totalBatches} batches`
              : "Preparing page text..."}
          </p>

          {progress.totalBatches > 0 && (
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.totalBatches}
              aria-valuenow={progress.completedBatches}>
              <div
                className="h-full bg-wikidata-blue"
                style={{ width: `${percentage}%` }}
              />
            </div>
          )}
        </div>
      )}

      {state === "completed" && (
        <p className="text-sm text-gray-700" role="status">
          Processing completed: {progress.completedBatches} batches. Explore the
          annotations on the page.
        </p>
      )}

      {state === "error" && (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-red-700">{error}</p>
          {hasPartialResults && (
            <p className="text-sm text-gray-700">
              {progress.completedBatches} of {progress.totalBatches} batches
              completed. Reload the page before retrying to avoid duplicate
              annotations.
            </p>
          )}
        </div>
      )}

      {state === "unavailable" && (
        <p className="text-sm text-gray-700" role="status">
          {error}
        </p>
      )}
    </div>
  )
}

export default EntityLinkingPanel
