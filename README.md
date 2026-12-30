# GetMe.ai

GetMe.ai helps students, recruiters, and college placement teams manage campus hiring. Students can review their résumés and apply to placement drives. Recruiters can create campaigns, shortlist candidates, and track hiring results.

| Dashboard | What you can do |
| --- | --- |
| Student | Get role recommendations, take assessments, and track interviews |
| Recruiter | Draft job descriptions, review candidates, and record feedback |
| Training and placement officer (TPO) | Monitor campaigns and placement analytics |
| Administrator | Manage users, companies, and institutions, and review audit logs |

## Run locally

You'll need Python 3.11 or newer, Node.js 20.9 or newer, and npm. Start each terminal in the repository root, where `Backend` and `Frontend` sit side by side.

### 1. Start the FastAPI backend

In the first terminal, create a virtual environment and install the Python dependencies.

```sh
cd Backend
python -m venv .venv
```

Activate it with `.\.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS and Linux.

```sh
python -m pip install -r requirements.txt
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copy [`.env.example`](Backend/.env.example) to `Backend/.env` and replace the example `SECRET_KEY` with the generated value. You can leave `OPENROUTER_API_KEY` blank for local development.

```sh
python main.py
```

The API creates its tables in `Backend/getmeai.db` on first startup. Check that [the health endpoint](http://localhost:8000/health) returns `{"status":"ok"}`. Explore the endpoints in the [interactive API docs](http://localhost:8000/docs).

### 2. Start the Next.js frontend

In a second terminal, run the following commands.

```sh
cd Frontend
npm ci
npm run dev
```

Open [GetMe.ai](http://localhost:3000) and [register a student account](http://localhost:3000/register) to explore the dashboard. A fresh database starts without sample campaigns. Recruiter registration requires an administrator to add a company first.

## Configuration

The default URLs work when both services run locally. If you change ports or hosts, update the corresponding settings and restart the services.

| Variable | File | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `Frontend/.env.local` | API base URL, defaulting to `http://localhost:8000` |
| `CORS_ORIGINS` | `Backend/.env` | Comma-separated frontend origins, defaulting to `http://localhost:3000` |
| `DATABASE_URL` | `Backend/.env` | SQLAlchemy connection URL, defaulting to `sqlite:///./getmeai.db` |
| `SECRET_KEY` | `Backend/.env` | Private key used to sign login tokens |
| `OPENROUTER_API_KEY` | `Backend/.env` | Enables requests to OpenRouter |
| `OPENROUTER_MODEL` | `Backend/.env` | Selects the model used for AI requests |

Without an OpenRouter key, the [AI service](Backend/app/ai_service.py) uses local keyword matching and templates for tasks such as résumé scoring, role recommendations, job descriptions, and assessment generation. With a key configured, requests can send résumé text and other inputs to OpenRouter.

## Code guide

- [Frontend routes](Frontend/src/app) contain the Next.js 16 and React 19 dashboards, written in TypeScript and styled with Tailwind CSS.
- [Frontend API client](Frontend/src/lib/api.ts) connects the dashboards to FastAPI.
- [Backend routes](Backend/app/routes.py) handle authentication and placement workflows.
- [SQLAlchemy models](Backend/app/models.py) define database tables. [Pydantic schemas](Backend/app/schemas.py) define API payloads.

To test a production frontend build, stop the development server and run `npm run build` followed by `npm start` from `Frontend`. Keep the API running.

## License

Released under the [MIT License](LICENSE).
