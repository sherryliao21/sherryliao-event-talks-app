# BigQuery Release Insights 🚀

A modern, responsive web application dashboard designed to fetch, organize, search, and share Google Cloud BigQuery release notes. 

Built with **Python Flask** (backend) and **Vanilla HTML, JavaScript, and CSS** (frontend).

---

## 🌟 Key Features

* **Granular Release Cards**: Google Cloud aggregates multiple updates under a single day. This application automatically parses and splits these entries (by `<h3>` headers) into individual, category-specific cards (e.g., Features, Announcements, Issues, Deprecated).
* **Smart Local Caching**: Implements a 15-minute in-memory cache for XML feed results to optimize response times and respect Google API rate limits.
* **Instant Feed Refresh**: Clean refresh trigger with dynamic loading spinners and skeleton shimmers, bypassing cache with a `?refresh=true` API call.
* **Live Search & Filter**: Real-time keyword query matchers and category badge filters.
* **Multi-Select Draft Sharing**: Select single or multiple updates to draft a summary and tweet about them.
* **Twitter / X Composer Integration**: Computes Twitter's character constraints (flat 23 characters for URLs, leaving 256 for text), providing interactive composers, character budgets, and opening a native Twitter Web Intent window.
* **Cloud Dark-Mode Aesthetics**: Sleek dark UI with glassmorphism components (`backdrop-filter`), CSS variables, responsive viewport grids, and micro-animations.

---

## 🛠️ Technology Stack

* **Backend**:
  - Python 3
  - Flask (Web Framework)
  - BeautifulSoup 4 (HTML Parser)
  - Requests (HTTP Client)
  - ElementTree (XML Parser)
* **Frontend**:
  - Semantic HTML5
  - Vanilla CSS3 (Custom Grid, Variables, Keyframe Transitions)
  - Vanilla JS (ES6+, Fetch API, State Management)
  - Inline SVG Vectors

---

## 📂 Project Structure

```text
bq-releases-notes/
│
├── app.py                 # Flask server, Atom feed scraper, cache and parser
├── requirements.txt       # Project python dependencies
├── .gitignore             # Git ignore patterns
├── README.md              # Project overview & running instructions
│
├── templates/
│   └── index.html         # Semantic structure, layout templates, modals
│
└── static/
    ├── app.js             # AJAX fetches, state managers, filters, Twitter Web Intent
    └── style.css          # Color themes, responsive layouts, glassmorphism, animations
```

---

## 🚀 Getting Started

### 1. Prerequisites
Make sure you have **Python 3** installed on your local machine.

### 2. Clone the repository
```bash
git clone https://github.com/sherryliao21/sherryliao-event-talks-app.git
cd sherryliao-event-talks-app
```

### 3. Install Dependencies
It is recommended to run this inside a virtual environment:
```bash
# Create a virtual environment
python3 -m venv venv
source venv/bin/activate

# Install required packages
pip install -r requirements.txt
```

### 4. Run the Application
Start the Flask development server:
```bash
python app.py
```

### 5. Open in Web Browser
Open your browser and navigate to:
👉 **[http://127.0.0.1:5001/](http://127.0.0.1:5001/)**

*(Note: The server runs on port `5001` to avoid conflicts with macOS AirPlay services on port `5000`.)*

---

## 🐦 Twitter / X Web Intent Sharing Workflow

1. Click any release card to select it (or click the **Tweet** button directly for single sharing).
2. Selecting cards opens the bottom **Selection Bar** summarizing chosen items.
3. Click **Tweet Selection** to open the custom Composer Modal.
4. Preview, edit, and click **Open X and Tweet** to automatically launch a pre-filled Twitter post page.
