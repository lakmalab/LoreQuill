# LoreQuill AI Studio 🖋️

LoreQuill is a full-stack studio designed for generating, editing, and managing long-form, chapter-based webnovels. It features a persistent memory engine that tracks characters, worldbuilding, and plot threads across hundreds of chapters.

## 🚀 Quick Start

Follow these steps to get the studio running on your local machine.

### Prerequisites
- **Python 3.9+**
- **Node.js & npm**
- **LM Studio** (Optional, for local LLM generation)

---

## ⚙️ Setup & Installation

### 1. Backend Setup
Open a terminal and navigate to the `backend` directory:

```bash
cd backend
```

Create and activate a virtual environment:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

Install the required Python packages:
```bash
pip install -r requirements.txt
```

### 2. Frontend Setup
Open a second terminal window and navigate to the `frontend` directory:

```bash
cd frontend
```

Install the Node.js dependencies:
```bash
npm install
```

---

## 🏃 Running the Studio

### Step 1: Start the Backend
In the **first** terminal (where the backend is set up):
```bash
uvicorn app.main:app --reload
```
The backend will start at `http://127.0.0.1:8000`.

### Step 2: Start the Frontend
In the **second** terminal (where the frontend is set up):
```bash
npm run dev
```
The frontend will usually start at `http://localhost:5173`.

### Step 3: Connect an LLM (Local Option)
To use a local model via **LM Studio**:
1. Open LM Studio and load a model.
2. Go to the **Local Server** tab and click **Start Server**.
3. Ensure it is running on `http://localhost:1235`.
4. In the LoreQuill Studio UI, set your provider to **LM Studio**.

---

## 🏗️ Architecture Overview
- **Backend:** FastAPI (Python)
- **Database:** SQLite + SQLAlchemy
- **Frontend:** React + TypeScript + Tailwind CSS
- **Memory Engine:** A 4-layer pipeline (World Bible, Entity Registry, Plot Tracker, Episodic Memory).
