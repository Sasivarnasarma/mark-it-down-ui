# MarkItDown Studio 🚀

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A sleek, premium, self-hosted web workspace built on Microsoft's **`MarkItDown`** engine to convert any document, media file, directory, or URL into clean, structured Markdown. It features live side-by-side previews, custom reading themes, syntax highlighting, batch export options, and API rate-limiting.

---

## 🗺️ Architecture Overview

The application follows a modern decoupled architecture structured for local development and containerized production deployments:

```mermaid
graph TD
    Client[Web Browser Client] -->|HTTP / API Requests| Nginx{Nginx Reverse Proxy}
    Nginx -->|Route static requests| StaticAssets[Static HTML/CSS/JS]
    Nginx -->|Route /api/*| FastAPI[FastAPI Backend Server]
    FastAPI -->|Rate Limit Validation| SlowAPI[SlowAPI Rate Limiter]
    FastAPI -->|Invokes Engine| MID[Microsoft MarkItDown Core]
    MID -->|Converts| Doc[PDF, Office, EPub, ZIP, Audio, Images]
```

---

## ✨ Key Features

### 1. Multi-Format Conversion Subsystem
Powered by Microsoft's `MarkItDown` engine, the studio parses a wide range of documents:
*   **Office Documents**: Word (`.docx`), Excel (`.xlsx`), PowerPoint (`.pptx`).
*   **Structured Publications**: EPub books, PDFs, and HTML files.
*   **Data & Configs**: CSV, JSON, XML, YAML.
*   **Media**: Extracts images metadata and converts audio file tracks to text transcripts via speech recognition.

### 2. Batch Uploads & Directory Traversals
*   **Multiple File Selection**: Drag-and-drop or browse multiple files in the upload zone.
*   **Directory Upload**: Select whole folder structures. The backend recursively parses the directory.
*   **Gitignore Compliance**: The folder parser dynamically loads and respects your project's `.gitignore` rules, automatically ignoring binaries and directory ignores (`node_modules`, `__pycache__`, `.git`, `venv`).

### 3. Batch Export Modes
When converting multiple files or folders, choose between:
*   **Merge to single `.md`**: Combines all parsed files into a single, beautifully structured Markdown file.
*   **ZIP Archive Export**: Converts each file individually and downloads them bundled together in a compressed `.zip` package.

### 4. Interactive Live Preview & Customizations
*   **Highlight Mode**: Renders the raw Markdown with live, colored syntax highlighting via Prism.js.
*   **Edit Mode**: Fallback plain-text editor workspace that lets you edit the Markdown file content directly. Edits sync instantly with the preview!
*   **Theme Switcher**: Toggle preview layouts between a customized **Dark Slate Theme** and **Light Mode**.
*   **Font Customizer**: Swap reading font families on the fly between **Sans-Serif** (Outfit), **Serif** (Georgia), and **Monospace** (JetBrains Mono).

### 5. Unified HTML Export
*   **Copy HTML**: Formats the converted document and copies the raw HTML node representation directly to the clipboard (ideal for publishing directly to WordPress, Medium, or rich text mail clients).
*   **Download HTML**: Packages the output into a styled, standalone `.html` web document readable in any browser.

---

## 🛠️ Technology Stack

*   **Backend**: 
    *   [FastAPI](https://fastapi.tiangolo.com/) (High-performance web API framework)
    *   [Microsoft MarkItDown](https://github.com/microsoft/markitdown) (Core document conversion engine)
    *   [SlowAPI](https://github.com/laurents/slowapi) (Token bucket rate limiter)
    *   [Uvicorn](https://www.uvicorn.org/) (ASGI server implementation)
*   **Frontend**: 
    *   HTML5, Vanilla CSS3 (Custom Glassmorphic Layout system built with HSL variables)
    *   Vanilla ES6 JavaScript (CORS-compliant async fetches, base64 ZIP decoder, and localStorage history logger)
    *   [Prism.js](https://prismjs.com/) (Code syntax colorizer)
    *   [marked.js](https://marked.js.org/) (Client-side Markdown-to-HTML parser)
*   **Deployment**: 
    *   [Docker](https://www.docker.com/) & [Docker Compose](https://docs.docker.com/compose/)
    *   [Nginx](https://www.nginx.com/) (As reverse proxy and HTTP load balancer)

---

## ⚡ Quick Start

### 🚀 Running on Windows (Recommended)
Double-click the [run.bat](file:///home/coder/mark-it-down-ui/run.bat) launcher script in the root directory. 

The launcher automatically:
1.  Verifies Python is installed on your system.
2.  Validates if the virtual environment (`venv`) is functional (falling back automatically to system Python if it's corrupt).
3.  Checks and installs/upgrades all dependencies from `requirements.txt`.
4.  Launches the server in a `cmd /k` window (which **stays open** to display startup errors instead of closing instantly).
5.  Opens your browser to the web studio interface.

### 🐧 Running on Linux / macOS
Run the unified Python launcher script:
```bash
python3 run.py
```
This automatically handles virtual environment creation, package installation, and starts Uvicorn with reload flags.

---

## 🐳 Docker Deployment

To launch the entire stack in production-mode behind Nginx, run:
```bash
docker compose up -d
```

*   **Web API Service**: Runs Uvicorn inside a lightweight `python:3.11-slim` container, secured with a non-privileged system user (`appuser`).
*   **Nginx Service**: Routes public traffic on port `80` to the internal API container.

Manage the containers using:
```bash
# Check service status
docker compose ps

# View live container logs
docker compose logs -f

# Stop and tear down services
docker compose down
```

---

## 🔌 API Documentation

All API endpoints are protected by rate limits.

| Endpoint | Method | Rate Limit | Description |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | 60/min | Checks service health and verifies if converter subsystem is loaded. |
| `/api/convert` | `POST` | 20/min | Upload a single file (Form Data `file`) to convert it to Markdown. |
| `/api/convert-url` | `POST` | 10/min | Convert a web page or YouTube video link (JSON body `{"url": "..."}`). |
| `/api/convert-folder` | `POST` | 10/min | Upload a list of files (Form Data `files`) and specify `export_type` (`"merge"` or `"zip"`). |

---

## 📂 Project Structure

```text
├── app/
│   ├── main.py          # FastAPI application server and endpoints logic
│   └── static/          # Client-side web studio assets
│       ├── app.js       # App workflow (fetches, history, DOM events)
│       ├── index.html   # Main workspace layout
│       └── style.css    # Responsive HSL and dark/light preview themes
├── docker/
│   ├── Dockerfile       # Production API build instruction file
│   └── nginx.conf       # Proxy server routing rule definitions
├── deploy.sh            # One-click shell deployment script
├── run.bat              # Bulletproof Windows script launcher
├── run.py               # Linux/macOS Python service loader
└── requirements.txt     # Python server package requirements list
```

## 👥 Contributors

*   **[Sasivarnasarma](https://github.com/Sasivarnasarma)** - Reorganized directory structures, formatted changes, and optimized folder conversion modules.

---

## ⚖️ License
Distributed under the **MIT License**. See the `LICENSE` file for more details.
