# 📚 LearnVault – Student Resource Portal

A full-stack learning resource portal built with a **Django REST API backend** and a **React + Vite frontend** featuring a modern Neo-Brutalist Pop UI design style.

---

## 🏗 Project Architecture

```
learnvalue-python-main/
├── backend/                    # Pure Django REST Framework API
│   ├── core/                   # Django settings, CORS & API URLs
│   ├── resources/              # Data models, serializers, API views
│   ├── db.sqlite3              # Database
│   ├── manage.py               # Django CLI runner
│   └── requirements.txt        # Python dependencies
│
└── frontend/                   # React + Vite Single Page Application
    ├── index.html              # App entry HTML with Syne & Plus Jakarta Sans fonts
    ├── vite.config.js          # Vite config
    ├── package.json            # React dependencies
    └── src/
        ├── index.css           # Neo-Brutalist Pop UI Design System
        ├── App.jsx             # React Router setup & auth guards
        ├── main.jsx            # React root mount
        ├── context/
        │   └── AuthContext.jsx # Auth state & toast notification provider
        ├── services/
        │   └── api.js          # REST API Client & JWT token manager
        ├── components/
        │   ├── Navbar.jsx      # Neo-Brutalist Navbar component
        │   └── Toast.jsx       # Notification toast component
        └── pages/
            ├── Login.jsx       # Sign In view
            ├── Register.jsx    # Account registration view
            ├── Home.jsx        # Resource search & filter grid
            ├── ResourceDetail.jsx # Detail, YouTube embed, likes, comments
            ├── ResourceForm.jsx   # Create & Edit resource form
            └── Profile.jsx     # User profile & profile edit view
```

---

## 🎨 UI Style Features (Neo-Brutalist Pop Aesthetic)

- **Borders & Hard Shadows**: Thick solid dark borders (`2.5px solid #0f172a`) paired with hard offset drop shadows (`4px 4px 0px #0f172a`).
- **Color Palette & Gradients**: Vibrant purple-violet gradients (`linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7)`), crisp white cards, pastel pill badges, and light dotted pattern background.
- **Typography**: Google Fonts **Syne** (for bold headings) and **Plus Jakarta Sans** (for body text).
- **Interactive Controls**: Tactile button press and card hover elevation.

---

## 🚀 How to Run

### 1. Start the Backend API (Terminal 1)

```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
- REST API: `http://127.0.0.1:8000/api/`
- Admin Panel: `http://127.0.0.1:8000/admin/`

### 2. Start the React Frontend (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```
Open your browser at the URL shown by Vite (e.g., `http://localhost:5173`).

---

## 🔑 Demo Credentials

| Role | Username | Password |
|---|---|---|
| **Admin** | `admin` | `admin123` |
| **Teacher** | `mspriya` | `demo1234` |
| **Student** | `rahul_student` | `demo1234` |
