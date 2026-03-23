.PHONY: dev dev-api dev-frontend install

install:
	pip install -e ".[dev]"
	cd src/frontend && npm install

dev-api:
	cd src/backend && uvicorn main:app --reload --host 0.0.0.0 --port 8000

dev-frontend:
	cd src/frontend && npx vite dev --port 5173

dev:
	honcho start -f Procfile.dev
