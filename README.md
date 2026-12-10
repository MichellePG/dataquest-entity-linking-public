# DataQuest — Wikidata Entity Linking

DataQuest is a browser extension for exploring connections between web pages and Wikidata. It combines identification of a webpage's main Wikidata entity with entity linking annotations over the text of the page, allowing users to discover and explore entities directly while browsing.

This version extends the original DataQuest project developed by Diego Pizarro with text-based entity linking and inline semantic annotations.


## Installation

DataQuest - Entity Linking is available on the
[Chrome Web Store](https://chromewebstore.google.com/detail/dataquest-entity-linking/ioolapblnaelnbndbfiefhmboghpinod).

The extension can be installed directly from the store without building the project locally.

## Features

### Explore the main entity of a webpage

DataQuest identifies the Wikidata entity associated with the current webpage when a suitable mapping is available.

The extension provides several sections:

- **Info:** Information about the main Wikidata entity.
- **Navigation:** Links to other websites associated with the entity.
- **Similar:** Related entities, when available.

Main-entity identification is based on URL information and Wikidata properties, including external identifiers and formatter URLs.

### Annotate entities in webpage text

The **Annotations** section provides a separate entity linking feature that identifies entity mentions in webpage paragraphs and connects them to Wikidata.

After processing, recognized mentions are annotated directly in the webpage. Hovering over an annotation displays available information about the corresponding Wikidata entity, including its label, description, identifier, and related links.

This feature works independently of main-entity identification. A webpage can be annotated even when DataQuest cannot identify its main entity.

### Entity linking providers

DataQuest supports three processing configurations:

- **ReFinED:** Entity linking using ReFinED.
- **OpenTapioca:** Entity linking using OpenTapioca.
- **Combined:** Combines results from ReFinED and OpenTapioca. This is the default configuration.

### Configurable processing

Text is processed in batches. Under **Advanced options**, users can select target batch sizes of 2,500, 5,000, 8,000, or 12,000 characters. The default target size is 8,000 characters.

Paragraphs are kept intact during segmentation, so individual batches can exceed the selected target size. Processing progress is displayed in the extension popup.

## How to use DataQuest

1. Open a webpage and click the DataQuest extension icon.
2. Explore the **Info**, **Navigation**, and **Similar** sections when a main Wikidata entity is available.
3. Open **Annotations** to access text-based entity linking.
4. Optionally select an entity linking provider and target batch size under **Advanced options**.
5. Click **Process page** to begin annotating the webpage.
6. Hover over annotated mentions to explore their Wikidata information.

The annotations feature can also be used on pages where no main Wikidata entity was identified.

## Privacy and remote processing

Text-based entity linking is optional and is initiated by the user. When the user chooses to process a page, DataQuest extracts text from the webpage's paragraphs and sends it over HTTPS to a university-operated backend for entity recognition.

This may include text outside the main article, as well as private or sensitive information contained in webpage paragraphs. Users should only process pages whose text they are comfortable sending for analysis.

Before the first annotation request, DataQuest displays a consent notice. Privacy information remains available from the Annotations interface.

The extension uses browser storage for preferences and consent information. The remote server infrastructure may retain HTTP request logs.

## Architecture

DataQuest includes two independent processing pipelines.

**Pipeline 1 — Main-entity identification**

Uses the webpage URL and Wikidata information to identify the main entity associated with the page and retrieve related information.

**Pipeline 2 — Text-based entity linking**

Extracts text from webpage paragraphs, splits it into batches, sends processing requests to a remote Entity Linking backend, receives entity mentions and Wikidata identifiers, and inserts interactive annotations into the document.

The two pipelines operate independently: failure to identify a page's main entity does not prevent text-based annotations.

## Development

The browser extension is developed using React, TypeScript, and Plasmo.

### Prerequisites

- Node.js
- pnpm
- A Chromium-based browser

The development environment used for this project includes Node.js 24, pnpm 8, and Plasmo 0.84.

### Run locally

Clone the repository:

```bash
git clone https://github.com/MichellePG/dataquest-entity-linking.git
cd dataquest-entity-linking
```

Install dependencies:

```bash
pnpm install
```

Start the development environment:

```bash
pnpm dev
```

In Chromium, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `build/chrome-mv3-dev`.

### Build for production

```bash
pnpm build
```

The production extension is generated in `build/chrome-mv3-prod` and can be loaded as an unpacked extension for testing.

The annotation feature uses a remote backend. Running the browser extension locally does not automatically start or deploy the backend services.

## Limitations

- Main-entity identification depends on the availability of appropriate Wikidata mappings.
- Text annotation currently focuses on webpage paragraph elements.
- Entity linking results depend on the selected provider, the text being processed, and external service availability.
- Remote processing requires network connectivity and a functioning backend.
- Some pages or browser-restricted contexts may not support extension content scripts.

## Authors and acknowledgments

- **Diego Pizarro:** Original DataQuest browser extension.
- **Michelle Pérez:** Extension of DataQuest with text-based entity linking, inline annotations, processing controls, and integration with a remote entity linking backend.

### Third-party tools and resources

DataQuest integrates the following entity linking systems through its remote backend:

- **[ReFinED](https://github.com/amazon-science/ReFinED):** An entity linking system developed by Tom Ayoola and collaborators, released under the Apache License 2.0.
- **[OpenTapioca](https://github.com/opentapioca/opentapioca):** A Wikidata entity linking system developed by Antonin Delpeuch, released under the Apache License 2.0.

DataQuest also relies on **[Wikidata](https://www.wikidata.org/)** for entity identifiers and information.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

The original DataQuest extension was developed by Diego Pizarro (2023).
The text-based entity linking extension was developed by Michelle Pérez (2026).
