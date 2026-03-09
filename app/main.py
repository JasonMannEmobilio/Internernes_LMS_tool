from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import stations, savings

app = FastAPI(title="Charging Station Analysis API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development, allow all. Restrict in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stations.router, prefix="/api/stations", tags=["stations"])
app.include_router(savings.router, prefix="/api/savings", tags=["savings"])

@app.get("/")
def read_root():
    return {"message": "Welcome to the Charging Station Analysis API"}
