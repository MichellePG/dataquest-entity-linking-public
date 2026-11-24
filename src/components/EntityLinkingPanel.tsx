import { useEffect, useState } from "react"

import type {
  EntityLinkingProgress,
  EntityLinkingProvider
} from "~types/entityLinking"

const PRIVACY_CONSENT_KEY = "dataquestAnnotationsConsentV2"
const TAB_SETTINGS_PREFIX = "dataquestEntityLinkingTabV1:"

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
  provider: null,
  batchSize: null
}

const getProcessingErrorDetails = (error: string) => {
  const httpMatch = error.match(/\bHTTP\s+(\d{3})\b/i)
  const status = httpMatch ? Number(httpMatch[1]) : null

  if (status !== null) {
    const technicalDetails = `HTTP ${status}`

    if (status === 404) {
      return {
        title: "Processing service not found",
        message:
          "The requested processing service could not be found. " +
          "Please try again later.",
        technicalDetails
      }
    }

    if (status === 500) {
      return {
        title: "Server processing error",
        message:
          "The server encountered a problem while analyzing the text. " +
          "Please try again later.",
        technicalDetails
      }
    }

    if (status === 400 || status === 422) {
      return {
        title: "Invalid processing request",
        message:
          "The server could not process the submitted text. " +
          "Please try again.",
        technicalDetails
      }
    }

    if (status === 408) {
      return {
        title: "Request timed out",
        message:
          "The server did not receive the complete request in time. " +
          "Please try again.",
        technicalDetails
      }
    }

    if (status === 429) {
      return {
        title: "Too many requests",
        message:
          "The service is receiving too many requests. " +
          "Please wait a moment before trying again.",
        technicalDetails
      }
    }

    if (status === 502 || status === 503) {
      return {
        title: "Processing service unavailable",
        message:
          "The processing service is temporarily unavailable. " +
          "Please try again later.",
        technicalDetails
      }
    }

    if (status === 504) {
      return {
        title: "Server response timed out",
        message:
          "The processing service took too long to respond. " +
          "Please try again later.",
        technicalDetails
      }
    }

    return {
      title: "Processing request failed",
      message:
        "The server could not complete the request. " +
        "Please try again later.",
      technicalDetails
    }
  }

  if (/timed out/i.test(error)) {
    return {
      title: "Processing timed out",
      message:
        "The request took too long to complete. " +
        "Please try again later.",
      technicalDetails: null
    }
  }

  if (/failed to fetch|networkerror|network request failed/i.test(error)) {
    return {
      title: "Connection error",
      message:
        "Could not connect to the Entity Linking server. " +
        "Please check your connection and try again.",
      technicalDetails: null
    }
  }

  if (/invalid .*entity linking response|invalid entities in entity linking response/i.test(error)) {
    return {
      title: "Unexpected server response",
      message:
        "The processing service returned an unexpected response. " +
        "Please try again later.",
      technicalDetails: null
    }
  }

  if (error === "No paragraphs found on this page") {
    return {
      title: "No paragraphs found",
      message: "No text paragraphs were found on this page.",
      technicalDetails: null
    }
  }

  return {
    title: "Could not complete processing",
    message: error || "An unexpected error occurred.",
    technicalDetails: null
  }
}

const EntityLinkingPanel = () => {
  const [state, setState] = useState<PanelState>("checking")
  const [progress, setProgress] =
    useState<EntityLinkingProgress>(initialProgress)
  const [error, setError] = useState("")
  const [selectedProvider, setSelectedProvider] =
    useState<EntityLinkingProvider>("combined")

  const [selectedBatchSize, setSelectedBatchSize] = useState(5000)
  const [advancedOptionsOpen, setAdvancedOptionsOpen] = useState(false)
  const [privacyDetailsOpen, setPrivacyDetailsOpen] = useState(false)
  const [privacyPromptOpen, setPrivacyPromptOpen] = useState(false)
  const [checkingConsent, setCheckingConsent] = useState(false)

  const persistPreference = async (
    tabField: "provider" | "batchSize",
    value: EntityLinkingProvider | number
  ) => {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })

      if (tab?.id !== undefined) {
        await chrome.storage.session.set({
          [`${TAB_SETTINGS_PREFIX}${tab.id}:${tabField}`]: value
        })
      }
    } catch (error) {
      console.error("Could not save Entity Linking preference:", error)
    }
  }

  useEffect(() => {
    let active = true
    let interval: number | undefined

    const validProvider = (value: unknown): value is EntityLinkingProvider =>
      value === "combined" ||
      value === "refined" ||
      value === "opentapioca"

    const validBatchSize = (value: unknown): value is number =>
      value === 2500 ||
      value === 5000 ||
      value === 8000 ||
      value === 12000

    const updateStatus = (result: EntityLinkingProgress) => {
      if (
        !result ||
        !["idle", "processing", "completed", "error"].includes(result.status)
      ) {
        throw new Error("Invalid processing status received.")
      }

      setProgress(result)
      setState(result.status)
      setError(result.error ?? "")
    }

    const initialize = async () => {
      try {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true
        })

        if (tab?.id === undefined) {
          throw new Error("No active tab found.")
        }

        const providerTabKey =
          `${TAB_SETTINGS_PREFIX}${tab.id}:provider`
        const batchTabKey =
          `${TAB_SETTINGS_PREFIX}${tab.id}:batchSize`

        const [tabStored, result] = await Promise.all([
          chrome.storage.session.get([
            providerTabKey,
            batchTabKey
          ]),
          chrome.tabs.sendMessage<
            { type: string },
            EntityLinkingProgress
          >(tab.id, { type: "entity-linking:get-status" })
        ])

        if (!active) return

        updateStatus(result)

        const preferredProvider = tabStored[providerTabKey]
        const preferredBatch = tabStored[batchTabKey]
        setSelectedProvider(
          validProvider(preferredProvider)
            ? preferredProvider
            : validProvider(result.provider)
            ? result.provider
            : "combined"
        )

        setSelectedBatchSize(
          validBatchSize(preferredBatch)
            ? preferredBatch
            : validBatchSize(result.batchSize)
            ? result.batchSize
            : 5000
        )

        interval = window.setInterval(() => {
          void chrome.tabs.sendMessage<
            { type: string },
            EntityLinkingProgress
          >(tab.id, { type: "entity-linking:get-status" })
            .then((current) => {
              if (active) updateStatus(current)
            })
            .catch((error) => {
              if (active) {
                console.error("Could not refresh Entity Linking status:", error)
                setState("unavailable")
              }
            })
        }, 1500)
      } catch (error) {
        if (!active) return

        setState("unavailable")
        setError(
          "Annotations are not available on this page. " +
          "Try a supported article and reload it."
        )
        console.error("Could not initialize Entity Linking:", error)
      }
    }

    void initialize()

    return () => {
      active = false
      if (interval !== undefined) window.clearInterval(interval)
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
        provider: selectedProvider,
        batchSize: selectedBatchSize
      })
      setState("processing")
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not start annotations."
      )
      setState("error")
    }
  }

  const handleProcessClick = async () => {
    if (checkingConsent) return

    setCheckingConsent(true)

    try {
      const stored = await chrome.storage.local.get(PRIVACY_CONSENT_KEY)

      if (stored[PRIVACY_CONSENT_KEY] === true) {
        await processPage()
      } else {
        setPrivacyPromptOpen(true)
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not check privacy preferences."
      )
      setState("error")
    } finally {
      setCheckingConsent(false)
    }
  }

  const confirmAndProcess = async () => {
    if (checkingConsent) return

    setCheckingConsent(true)

    try {
      await chrome.storage.local.set({
        [PRIVACY_CONSENT_KEY]: true
      })

      setPrivacyPromptOpen(false)
      await processPage()
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save privacy preferences."
      )
      setState("error")
    } finally {
      setCheckingConsent(false)
    }
  }

  const errorDetails = getProcessingErrorDetails(error)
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

      <div>
        <button
          type="button"
          onClick={() => setPrivacyDetailsOpen((open) => !open)}
          aria-expanded={privacyDetailsOpen}
          aria-controls="annotations-privacy-details"
          className="text-sm text-wikidata-blue underline">
          ⓘ Privacy information
        </button>

        {privacyDetailsOpen && (
          <div
            id="annotations-privacy-details"
            className="mt-2 rounded-lg bg-gray-100 p-3 text-sm text-gray-700 space-y-2">
            <p>
              DataQuest sends text extracted from this page's paragraphs
              to a university-operated server for entity recognition.
              The text may include content outside the main article.
            </p>
            <p>
              Paragraphs may contain private or sensitive information.
              Only process pages whose text you are comfortable sending
              for analysis.
            </p>
            <p>
              Processing is initiated by you. The server infrastructure
              may retain request logs.
            </p>
            <p>
              Entity-linking results may be cached temporarily in this
              browser session to avoid repeated processing. The cache
              does not store the original paragraph text and is cleared
              when the extension session ends.
            </p>
          </div>
        )}
      </div>

      {privacyPromptOpen && (
        <div
          className="rounded-lg border border-gray-300 bg-white p-4 space-y-3"
          role="dialog"
          aria-labelledby="annotations-consent-title">
          <h3
            id="annotations-consent-title"
            className="text-base font-semibold text-gray-900">
            Before you annotate a page
          </h3>

          <p className="text-sm text-gray-700">
            DataQuest will send text extracted from paragraphs on this
            webpage to a university-operated server for analysis and
            identification of Wikidata entities.
          </p>

          <p className="text-sm text-gray-700">
            This may include private or sensitive information, as well
            as text outside the main article. Only continue if you are
            comfortable sharing the page's paragraph text.
          </p>

          <p className="text-sm text-gray-700">
            Entity-linking results may be stored temporarily in this
            browser session to avoid repeated requests. The cache does
            not store the original paragraph text and is cleared when
            the extension session ends.
          </p>

          <p className="text-sm text-gray-700">
            Your choice will be saved in this browser. You can review
            this information later using Privacy information.
          </p>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrivacyPromptOpen(false)}
              disabled={checkingConsent}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmAndProcess()}
              disabled={checkingConsent}
              className="rounded-lg bg-wikidata-blue px-3 py-2 text-sm text-white disabled:opacity-50">
              Agree and process
            </button>
          </div>
        </div>
      )}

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
                onChange={(event) => {
                  const provider =
                    event.target.value as EntityLinkingProvider
                  setSelectedProvider(provider)
                  void persistPreference(
                    "provider",
                    provider
                  )
                }}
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
                onChange={(event) => {
                  const batchSize = Number(event.target.value)
                  setSelectedBatchSize(batchSize)
                  void persistPreference(
                    "batchSize",
                    batchSize
                  )
                }}
                disabled={!canProcess}
                className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-900 disabled:opacity-50">
                <option value={2500}>2,500 characters</option>
                <option value={5000}>5,000 characters (default)</option>
                <option value={8000}>8,000 characters</option>
                <option value={12000}>12,000 characters</option>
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
        onClick={() => void handleProcessClick()}
        disabled={!canProcess || checkingConsent || privacyPromptOpen}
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
        <p className="text-xs text-gray-600">
          You can close this popup while processing continues.
          Reopen it to check the progress.
        </p>
      )}

      {progress.provider !== null &&
        progress.batchSize !== null &&
        progress.status !== "idle" && (
          <p className="text-xs text-gray-600">
            Current page: {progress.provider === "combined"
              ? "Combined"
              : progress.provider === "refined"
              ? "ReFinED"
              : "OpenTapioca"} · {progress.batchSize.toLocaleString("en-US")} characters
          </p>
        )}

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
        <div
          className="rounded-lg border border-red-300 bg-red-500/[0.08] p-3 space-y-2"
          role="alert">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
              <span aria-hidden="true">⚠</span>
              {errorDetails.title}
            </p>
            <p className="text-sm text-gray-700">
              {errorDetails.message}
            </p>
            {errorDetails.technicalDetails && (
              <p className="text-xs text-gray-500">
                Technical details: {errorDetails.technicalDetails}
              </p>
            )}
          </div>
          {hasPartialResults && (
            <p className="text-sm text-gray-700">
              {progress.completedBatches} of {progress.totalBatches} batches
              completed. Annotations from completed batches remain available.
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
