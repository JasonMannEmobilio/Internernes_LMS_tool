from fastapi import APIRouter, HTTPException
from app.services.station_service import station_service

router = APIRouter()

@router.get("/average-price")
async def get_average_price():
    try:
        data = station_service.get_analytics_data()
        
        return {
            "average_price": data["global_average"],
            "providers": data["providers"],
            "analytics": data.get("analytics", {}),
            "currency": "EUR",
            "unit": "kWh",
            "is_mock_data": data.get("is_mock", False)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
