/** A short page with one problem per rule, for the "Try an example" button. */
export const EXAMPLE = `---
title: Set up webhooks
---

## Overview

This lets your app react when something changes. For the full event list, [click here](https://example.com/events).

## Create a webhook

There are 4 steps:

1. Open **Settings**.
2. Select **Webhooks**.
3. Paste your endpoint URL.

## Test the webhook

Send a test event from your terminal:

\`\`\`
curl -X POST https://example.com/hooks/test
\`\`\`

![screenshot](webhook-test.png)

The response matches the above example.
`;
