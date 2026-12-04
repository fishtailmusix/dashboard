# Fishtail Entertainment · YouTube Analytics Dashboard

A clean, responsive, dark-mode-ready YouTube analytics dashboard built for static hosting on **GitHub Pages**, configured for channel `UCHgmAx1l-I4peldi20Kzidg`.

## How Your API Key Stays 100% Hidden

No API key is ever stored in `index.html` or any client-side file. Instead:

1. Your YouTube Data API v3 key is saved inside **GitHub Repository Secrets** (`YT_API_KEY`).
2. A scheduled **GitHub Action** (`.github/workflows/update-data.yml`) runs once a day (and on manual trigger), calls `scripts/fetch-youtube.mjs` inside GitHub's private runner, and writes only public channel/video statistics to `data.json`.
3. GitHub Pages serves `index.html` and `data.json`—visitors only ever see the public statistics, never your API key.

---

## Project Structure

- `index.html` — Responsive analytics dashboard (light & dark mode, charts, video grid/table, search, filters, modal stats, CSV export)
- `scripts/fetch-youtube.mjs` — Node.js script that fetches channel & video stats using `YT_API_KEY` and updates `data.json` with daily history snapshots
- `.github/workflows/update-data.yml` — Automated daily GitHub Actions workflow
- `data.json` — Generated automatically by the GitHub Action once you run it

---

## Setup on GitHub (5 Minutes)

### 1. Push this folder to a GitHub repository
Create a new repository on GitHub (for example `fishtail-youtube-dashboard`), then push these files (`index.html`, `scripts/`, `.github/`, `.gitignore`, `README.md`).

### 2. Add your YouTube API Key as a Secret
1. Open your GitHub repository → **Settings** → **Secrets and variables** → **Actions**.
2. Click **New repository secret**.
3. Name: `YT_API_KEY`
4. Value: your YouTube Data API v3 key.
5. Click **Add secret**.

*(Tip: Also restrict your API key in Google Cloud Console to **YouTube Data API v3** only.)*

### 3. Allow GitHub Actions to commit `data.json`
1. Go to **Settings** → **Actions** → **General**.
2. Under **Workflow permissions**, ensure **Read and write permissions** is selected (already declared in `update-data.yml` too), then click **Save**.

### 4. Run the workflow once to create `data.json`
1. Go to the **Actions** tab → **Update YouTube data**.
2. Click **Run workflow** → **Run workflow**.
3. Wait ~15 seconds; it will commit `data.json` to your repository automatically.

### 5. Enable GitHub Pages
1. Go to **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose **Branch: `main`** and folder **`/ (root)`**, then click **Save**.
4. Your live dashboard URL (`https://<username>.github.io/<repo-name>/`) will be ready in ~1 minute!
