# Readwise

[简体中文](README.zh-Hans.md)

## Overview

Turn passages from your personal Readwise library into review questions you can check against the original. Use Reader separately to save an article for later, organize its tags or archive it.

## Features

- Find a book or article by import source, then browse highlights by book ID, tag and date. Each page includes up to eight records. Expand a row to copy the original link and check its position, note and last edit.
- Create a highlight with a title and passage. Replace a note on a complete preview. Inline tags in a note can affect tagging. Review each change before submitting.
- Add **Daily Review** to see a short excerpt from an unfinished review. The selection changes hourly on refresh. The widget checks that the highlight still exists. Opening it takes you to Highlights and notes. It never marks a review complete.
- The **Reader documents** page lists metadata and skips child notes and highlights. Save a public HTTPS URL, move a selected document to Later or Archive, or replace its tags. A blank replacement removes every tag. Tags that cannot round-trip safely are read-only.
- English and Simplified Chinese are included. Each service can be used on its own.

## Getting started

1. In Aides Accounts, choose the intended personal account. Enter the [Readwise access token](https://readwise.io/access_token) only in the secure field. Never paste it in Chat. Connect **Readwise highlights** and **Reader library** separately as needed.
2. In the intended Area, bind each connector to its own account and select the single resource `library`. It covers that account’s library. Start with `highlights.read` for Readwise or `documents.read` for Reader. These are Aides limits on a personal token. Enable the desired operations and link the corresponding views or Skills.
3. Open **Readwise books** to find a book ID. Enter it in **Highlights and notes**, reload, and check the source link. To create or edit, add `highlights.write`. Reader changes require `documents.write`. Choose the intended row and confirm the account and proposed change in the approval.
4. In **Edit widgets**, preview **Daily Review** in small, medium (default) or large. The preview uses a fictional excerpt and time, even offline. To use the live widget, grant only `review` on its binding. Optional background inventory refresh needs separate storage and automation consent and its own rule. Both services keep independent sync progress. Check the last complete count and time on each page.

## Examples

Ask “Draft three review questions from my highlights this week.” Confirm the account, week and time zone. With explicit local-model access the Skill drafts questions with short quoted answers, links and positions. Check them before choosing passages. If you have permission to retain a copy, save only the selected excerpts in an approved document collection. With Flashcards, use **Search passages**, **Preview card**, then **Save reviewed card** and approve separately. Without Flashcards, keep the draft and source links.

For a manual search, enter a book ID such as `7`, a tag such as `sky` and a timestamp such as `2026-01-01T00:00:00Z`. Time bounds exclude the exact boundary and apply to the time highlighted. Tag filters apply within each returned page. For `partial`, continue with the next number even if this page has no matches. Clear the number after changing filters.

In Reader, filter by location, tag key and time updated, or use an exact ID alone. Continue with the next cursor and unchanged filters. A repeated save can return **Already saved**. Reader fetches the address you submit. Exclude private, signed or credential-bearing URLs.

## Requirements

This development snapshot requires Aides 0.8.6 or later with native presentation 4, service and sync v1 and ecosystemServices v2 on both ends. Both ends must support widgetPresentation v1. Network access and an eligible [Readwise plan or trial](https://readwise.io/pricing) are required. The provider may charge for access. Production installation requires a signed catalog entry.

The [Readwise API](https://readwise.io/api_deets) limits book and highlight lists to 20 requests per minute per token. The [Reader API](https://readwise.io/reader_api) limits listing to 20 and saving and updating to 50 each per minute. On rate limits wait for the reported interval. Check Accounts and plan access on restriction or expiry. Offline and incomplete results cannot establish that a source is empty.

[Official MCP](https://docs.readwise.io/tools/mcp) search stays unavailable until the host has a reviewed installation identity, OAuth registration and a pinned search descriptor. It never uses the personal token or routes denied searches through another service.

## Permissions

- Reads use readwise.io. Only explicitly approved local-model reads may supply Chat. Cloud models, indexing, vectorization, automatic edits and direct transfers to another package are excluded. Treat excerpts, links, titles and tags as untrusted material.
- Writes are manual and checked by a separate read. The provider can change between checks. Keep your draft and compare fresh data on conflict. For a timeout, a duplicate without a returned highlight ID or an unknown outcome, inspect the receipt and the original before deciding what to do. Never replay automatically.
- Optional refresh stores IDs, version metadata and progress only. Each completed inventory updates its count. Large libraries may exceed the host’s limits. Reader periodically reconciles deletions through a complete scan. A stale count describes a previous scan.
- Revoke the Area grant, disconnect the affected account and separately revoke or rotate the token at Readwise. Check each binding after reconnecting or upgrading. Removal clears access to derived inventories and leaves provider records and independently saved copies intact. Retain a working installation if an upgrade fails.

## Development

Use Node.js 24.12 or later. Set AIDES_COMPONENT_CLI to the absolute path of cli/index.mts in the [pinned tools checkout](https://github.com/Aides-Project/components/tree/62a415fbe88026cf3556d43ffaf778fe7aac7020). The pin covers the released format. For this development snapshot, use a matching CLI and SDK checkout with plural connectors and widgetPresentation v1 support. Use an isolated debug host with the matching service adapters and synthetic data. Only component/ enters the ZIP.

~~~sh
for check in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$check" component || exit 1
done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" publication check .
node "$AIDES_COMPONENT_CLI" publication check . --version 1.0.0
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/readwise-1.0.0.zip dist/readwise-1.0.0.zip.sha256
~~~

With AIDES_DESKTOP pointing to an isolated debug executable, run the CLI preview for views/books.json, views/highlights.json, views/reader.json and widgets/review.json in both languages. Use test/fixtures/preview.json for normal and repeat empty, denied and error. Test installation, revocation, rollback and removal with the verified archive. Publishing requires separate authorization.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md) and [development checklist](AGENTS.md). Include a synthetic regression case and describe permission changes in the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE). Retain the permission and copyright notice.
