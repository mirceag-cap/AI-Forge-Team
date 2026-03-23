from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.agents import router as agents_router
from api.tickets import router as tickets_router
from api.messages import router as messages_router
from api.adrs import router as adrs_router
from api.process import router as process_router
from api.overview import router as overview_router
from api.errors import router as errors_router

app = FastAPI(title="Forge Dashboard API")

# CORS — allow the Vite dev server to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agents_router, prefix="/api")
app.include_router(tickets_router, prefix="/api")
app.include_router(messages_router, prefix="/api")
app.include_router(adrs_router, prefix="/api")
app.include_router(process_router, prefix="/api")
app.include_router(overview_router, prefix="/api")
app.include_router(errors_router, prefix="/api")


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}
