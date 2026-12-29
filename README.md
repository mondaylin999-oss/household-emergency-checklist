# Household Emergency Checklist

DOOMVERSE prototype for Monday Lin Paing Kee. Local demo only. Do not submit this zip from this packaging step.

When a household loses power, water, or a safe route home, people waste the first hour looking for torches, medicines, and papers. This app keeps one household checklist, emergency contacts, and a meeting point in a single local page.

## Requirements

- Node.js 18 or newer
- No paid API key
- No database server

## Run locally

From the unzipped folder:

```bash
cd 11-doomverse-household-emergency-checklist
npm install
npm start
```

`npm install` is optional because this project uses only the Node.js standard library. It is listed so the install step is explicit.

Then open:

- URL: http://127.0.0.1:3011
- Port: 3011

To use another port:

```bash
PORT=4011 npm start
```

## Seeded demo data

On first start the server copies `data/seed.json` to `data/state.json`. The demo household is **Riverside Flat 4B**, with three members, four emergency contacts, and checklists for go-bag, fire, flood, power cut, and medical needs.

Use **Reset demo data** in the page footer to restore the seed.

## Main workflow

1. Open http://127.0.0.1:3011
2. Review the readiness score for Riverside Flat 4B
3. Open a scenario such as **72-hour go-bag**
4. Tick or untick items and watch the score update
5. Add a custom item
6. Confirm contacts and the meeting point

## Idea document

Round 1 of DOOMVERSE asks for a short idea presentation. This zip includes:

- `docs/idea-brief.pdf` — idea PDF
- `docs/idea-brief.html` — source used to produce the PDF

## What this prototype does not do

- It does not send SMS, call emergency services, or use live weather
- It stores data only on this machine
- It is a local prototype, not a submitted hackathon entry

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/household-emergency-checklist/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.
