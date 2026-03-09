from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.station_service import station_service

router = APIRouter()

class SavingsRequest(BaseModel):
    monthly_usage_kwh: float
    current_price_per_kwh: float

@router.post("/calculate")
async def calculate_savings(request: SavingsRequest):
    # Use real average price from StationService
    analytics_data = station_service.get_analytics_data()
    our_average_price = analytics_data.get("global_average", 0.39)
    
    savings_per_kwh = request.current_price_per_kwh - our_average_price
    total_savings = savings_per_kwh * request.monthly_usage_kwh
    
    return {
        "monthly_savings": total_savings,
        "yearly_savings": total_savings * 12,
        "comparison": {
            "your_price": request.current_price_per_kwh,
            "our_price": our_average_price
        }
    }
