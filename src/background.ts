import { Storage } from "@plasmohq/storage"

const storage = new Storage({ area: "local" })

async function callAPI() {
  const response = await fetch("https://jsonplaceholder.typicode.com/todos/1")
  const json = await response.json()
  console.log("Background script", json)
  storage.set("data", json)
}

// Call the API on install

chrome.runtime.onInstalled.addListener(() => {
  callAPI()
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "changeIcon") {
    chrome.action.setIcon(
      {
        path: "/my-icon.png"
      },
      () => {
        console.log("Icon changed")
      }
    )
  }
})
