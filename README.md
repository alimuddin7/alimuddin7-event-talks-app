# BigQuery Release Radar 🚀

A premium web dashboard to track, filter, and share Google Cloud BigQuery release notes instantly. Built with Python Flask, Vanilla HTML5, Vanilla JavaScript, and Vanilla CSS.

![BigQuery Release Radar Dashboard Preview](https://img.shields.io/badge/BigQuery-Release%20Radar-3b82f6?style=for-the-badge)

## Features

- **Real-Time Release Notes Feed**: Fetches the official Google Cloud BigQuery Atom feed dynamically.
- **Offline Reliability & Performance**: Bypasses Python socket network limits on macOS by utilizing system `curl` subprocess calls.
- **Smart Categorization Badges**: Colors updates by category:
  - 🚀 **Feature** (Emerald Green)
  - ⚠️ **Deprecation** (Amber Yellow)
  - 🛑 **Issue** (Rose Red)
  - 🔄 **Change / Others** (Sky Blue)
- **Live Search & Chip Filtering**: Instant search across titles, types, and descriptions, along with quick filter chips.
- **Dynamic Selection & X/Twitter Share Intent**:
  - Click on any release card to select it.
  - Opens a floating bar with a quick tweet preview.
  - Custom character count with limit warning and auto-summarizer ensuring your tweet fits within X's 280-character limit.
  - Inline "Tweet" buttons for direct, one-click composition.
- **Premium UI/UX Design**: Glassmorphism elements, custom SVGs, background blur effects, and smooth cubic-bezier transitions.

---

## Getting Started

### Prerequisites

- Python 3.9+ (MacOS / Linux / Windows)
- Git

### Running Locally

1. **Navigate to the directory**:
   ```bash
   cd bq-releases-notes
   ```

2. **Activate the Virtual Environment**:
   ```bash
   source venv/bin/activate
   ```

3. **Start the Flask Application**:
   ```bash
   python app.py
   ```

4. **Open in your browser**:
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000).

---

## Push to GitHub

Since git cannot create new repositories on GitHub directly, please follow these simple steps to push this project to your GitHub account:

1. **Go to GitHub** and log in to your account.
2. **Create a new repository** named `alimuddin7-event-talks-app` (make sure it's empty, without a README or `.gitignore` initialized).
3. Once created, run the following command in your terminal inside this directory to push the code:
   ```bash
   git push -u origin main
   ```

---

## Tech Stack

- **Backend**: Python, Flask
- **Frontend**: Vanilla HTML5, JavaScript (ES6+), CSS3 (Modern custom design system)
- **Data Source**: Official BigQuery Feeds ([docs.cloud.google.com](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml))
