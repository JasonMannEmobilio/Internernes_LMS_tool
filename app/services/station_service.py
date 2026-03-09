from typing import List, Dict, Any, Optional
import requests
import pandas as pd
from datetime import datetime, timedelta
from app.services.auth import AuthService
import traceback

class StationService:
    def __init__(self):
        self.base_url = "https://e-mobilio.evc-net.com/api/platform"
        self.auth_service = AuthService()
        self._cache = None
        self._cache_timestamp = None
        self._cache_duration = timedelta(minutes=5)

    def get_analytics_data(self) -> Dict[str, Any]:
        """
        Fetches transactions and returns comprehensive analytics using Pandas.
        Includes a 5-minute server-side cache to respect API rate limits.
        """
        # Check cache first
        now = datetime.utcnow()
        if self._cache and self._cache_timestamp:
            if now - self._cache_timestamp < self._cache_duration:
                print("DEBUG: Returning cached analytics data.")
                return self._cache

        try:
            token = self.auth_service.get_token()
            headers = {
                "Authorization": f"Bearer {token}",
                "Accept": "application/ld+json",
                "Connection": "keep-alive",
                "Accept-Encoding": "gzip, deflate, br"
            }
            
            # Filter last 28 days for a more stable average (safer than 30 days for API limits)
            now = datetime.utcnow()
            twenty_eight_days_ago = now - timedelta(days=28)
            
            # Format as ISO 8601 for the API
            date_from_str = twenty_eight_days_ago.strftime("%Y-%m-%dT%H:%M:%S")
            date_to_str = now.strftime("%Y-%m-%dT%H:%M:%S")
            
            print(f"DEBUG: Fetching transactions from {date_from_str} to {date_to_str}")

            response = requests.get(
                f"{self.base_url}/transactions", 
                headers=headers,
                params={
                    "dateFrom": date_from_str,
                    "dateTo": date_to_str,
                    "itemsPerPage": 100, 
                },
                timeout=20
            )
            
            if response.status_code != 200:
                print(f"DEBUG: API Error {response.status_code}: {response.text}")
                
            if response.status_code == 401:
                return self._get_mock_data()
            
            response.raise_for_status()
            data = response.json()
            transactions = data.get("hydra:member", [])
            
            if not transactions:
                return self._get_empty_analytics()

            print(f"DEBUG: Found {len(transactions)} transactions.")
            
            # 2. Load into Pandas
            df = pd.json_normalize(transactions)
            
            # Pre-processing: Ensure date columns are datetime
            if "lastUpdateDate" in df.columns:
                df["lastUpdateDate"] = pd.to_datetime(df["lastUpdateDate"])
            
            # Use all fetched data for analytics
            df_recent = df.copy()
            
            if df_recent.empty:
                 print(f"DEBUG: df_recent is empty. Total rows: {len(df)}")
                 return self._get_empty_analytics()

            # Helper functions for nested list extractions
            def extract_cost(prices_list):
                if isinstance(prices_list, list):
                    # Pick the cost that represents the actual price (usually MspCustomer or positive CpoRoaming)
                    # We avoid summing everything because reimbursement (CpoCustomer) is often negative
                    costs = [float(p.get("totalCost", 0)) for p in prices_list if p.get("type") in ["MspCustomer", "CpoRoaming", "Local"]]
                    if not costs:
                         # Fallback to any positive cost if specific types aren't found
                         costs = [float(p.get("totalCost", 0)) for p in prices_list if float(p.get("totalCost", 0)) > 0]
                    return sum(costs)
                return 0.0

            def extract_vat_cost(prices_list):
                 if isinstance(prices_list, list):
                    costs = [float(p.get("totalCostIncVAT", 0)) for p in prices_list if p.get("type") in ["MspCustomer", "CpoRoaming", "Local"]]
                    if not costs:
                         costs = [float(p.get("totalCostIncVAT", 0)) for p in prices_list if float(p.get("totalCostIncVAT", 0)) > 0]
                    return sum(costs)
                 return 0.0
            
            def extract_idle_cost(prices_list):
                 if isinstance(prices_list, list):
                    costs = [float(p.get("idleMinuteCost", 0)) for p in prices_list if p.get("type") in ["MspCustomer", "CpoRoaming", "Local"]]
                    if not costs:
                         costs = [float(p.get("idleMinuteCost", 0)) for p in prices_list if float(p.get("idleMinuteCost", 0)) > 0]
                    return sum(costs)
                 return 0.0

            if "transactionPrices" in df.columns:
                df["calculated_cost"] = df["transactionPrices"].apply(extract_cost)
                df["calculated_vat_cost"] = df["transactionPrices"].apply(extract_vat_cost)
                df["calculated_idle_cost"] = df["transactionPrices"].apply(extract_idle_cost)
            else:
                 df["calculated_cost"] = 0.0
                 df["calculated_vat_cost"] = 0.0
                 df["calculated_idle_cost"] = 0.0

            if "totalEnergy" in df.columns:
                df["totalEnergy"] = pd.to_numeric(df["totalEnergy"], errors='coerce').fillna(0.0)
            else:
                df["totalEnergy"] = 0.0

            # DEBUG: Print some stats
            print(f"DEBUG: Max cost: {df['calculated_cost'].max()}, Max energy: {df['totalEnergy'].max()}")
            
            # --- ANALYTICS ---
            df_recent = df # Use all fetched data for now to avoid time sync issues

            # A. Provider Rates
            def get_provider_name(row):
                cpo = str(row.get("cpoProvider", ""))
                if "/providers/" in cpo:
                    try:
                        return f"CPO {cpo.split('/')[-1]}"
                    except:
                        pass
                
                # Check for flattened provider name
                if "provider.name" in row and pd.notna(row["provider.name"]):
                    return row["provider.name"]
                
                # Check for nested provider dict (if json_normalize didn't flatten it or structured differently)
                if "provider" in row and isinstance(row["provider"], dict):
                     return row["provider"].get("name", "Unknown")
                     
                return "Unknown"

            df_recent["provider_name"] = df_recent.apply(get_provider_name, axis=1)
            
            provider_stats = df_recent.groupby("provider_name").agg(
                total_cost=("calculated_cost", "sum"),
                total_energy=("totalEnergy", "sum")
            ).reset_index()
            
            provider_stats["average_price"] = provider_stats["total_cost"] / provider_stats["total_energy"]
            provider_stats["average_price"] = provider_stats["average_price"].fillna(0)
            
            providers_list = provider_stats[["provider_name", "average_price"]].rename(
                columns={"provider_name": "name"}
            ).to_dict("records")
            providers_list.sort(key=lambda x: x["average_price"])

            # Global Average: only include transactions that have both cost and energy > 0
            # to avoid skewing the average with failed/free sessions
            valid_sessions = df_recent[(df_recent["calculated_cost"] > 0) & (df_recent["totalEnergy"] > 0)]
            total_global_cost = valid_sessions["calculated_cost"].sum()
            total_global_energy = valid_sessions["totalEnergy"].sum()
            global_average = total_global_cost / total_global_energy if total_global_energy > 0 else 0
            
            print(f"DEBUG: Valid sessions for average: {len(valid_sessions)}")
            print(f"DEBUG: Global average: {global_average}")

            # B. Charging Speed Analysis
            power_col = "locationSnapshot.evse.power"
            # Try to find power column if exact match missing
            if power_col not in df_recent.columns:
                 cols = [c for c in df_recent.columns if "power" in c and "evse" in c]
                 if cols:
                     power_col = cols[0]
            
            speed_data = []
            if power_col in df_recent.columns:
                df_recent[power_col] = pd.to_numeric(df_recent[power_col], errors='coerce').fillna(0)
                speed_data = [
                    {"name": "Slow (<22kW)", "value": int(len(df_recent[df_recent[power_col] < 22]))},
                    {"name": "Fast (22-50kW)", "value": int(len(df_recent[(df_recent[power_col] >= 22) & (df_recent[power_col] <= 50)]))},
                    {"name": "Rapid (>50kW)", "value": int(len(df_recent[df_recent[power_col] > 50]))}
                ]
            else:
                speed_data = [
                    {"name": "Slow (<22kW)", "value": 0},
                    {"name": "Fast (22-50kW)", "value": 0},
                    {"name": "Rapid (>50kW)", "value": 0}
                ]

            # C. Idle Fees
            total_idle_fees = df_recent["calculated_idle_cost"].sum()

            # D. Peak Time Analysis
            time_data = []
            if "startDate" in df_recent.columns:
                df_recent["startDate"] = pd.to_datetime(df_recent["startDate"], errors='coerce')
                df_times = df_recent.dropna(subset=["startDate"]).copy()
                if not df_times.empty:
                    df_times["hour"] = df_times["startDate"].dt.hour
                    df_times["period"] = df_times["hour"].apply(lambda h: "Day (07-19)" if 7 <= h < 19 else "Night (19-07)")
                    counts = df_times["period"].value_counts()
                    time_data = [
                        {"name": "Day (07-19)", "value": int(counts.get("Day (07-19)", 0))},
                        {"name": "Night (19-07)", "value": int(counts.get("Night (19-07)", 0))}
                    ]
            
            if not time_data:
                 time_data = [{"name": "Day (07-19)", "value": 0}, {"name": "Night (19-07)", "value": 0}]

            # E. Location Heatmap (Top Cities & Map Data)
            city_col = "locationSnapshot.city"
            lat_col = "locationSnapshot.latitude"
            lon_col = "locationSnapshot.longitude"
            
            # fallback for coordinates if not directly in snapshot
            if lat_col not in df_recent.columns:
                 cols = [c for c in df_recent.columns if "latitude" in c]
                 if cols: lat_col = cols[0]
            if lon_col not in df_recent.columns:
                 cols = [c for c in df_recent.columns if "longitude" in c]
                 if cols: lon_col = cols[0]

            top_cities = []
            map_locations = []

            if city_col in df_recent.columns:
                # Top Cities Bar Chart Data
                city_counts = df_recent[city_col].value_counts().head(5)
                top_cities = [{"city": city, "sessions": int(count)} for city, count in city_counts.items()]

                # Map Data
                # Group by City + Coordinates to avoid duplicates if possible, or just city if coords missing
                if lat_col in df_recent.columns and lon_col in df_recent.columns:
                    # Ensure numeric
                    df_recent[lat_col] = pd.to_numeric(df_recent[lat_col], errors='coerce')
                    df_recent[lon_col] = pd.to_numeric(df_recent[lon_col], errors='coerce')
                    
                    # Drop rows without valid coordinates
                    df_map = df_recent.dropna(subset=[lat_col, lon_col])
                    
                    # Group by location
                    location_stats = df_map.groupby([lat_col, lon_col, city_col]).agg(
                        sessions=("calculated_cost", "count"),
                        avg_price=("calculated_cost", "mean") # Approximation
                    ).reset_index()
                    
                    map_locations = location_stats.rename(columns={
                        lat_col: "lat", 
                        lon_col: "lng", 
                        city_col: "name"
                    }).to_dict("records")
            
            # F. VAT
            total_vat_cost = df_recent["calculated_vat_cost"].sum()
            vat_reclaimable = total_vat_cost - total_global_cost

            # G. Home vs Public
            home_public_data = []
            if "homeCharging" in df_recent.columns:
                counts = df_recent["homeCharging"].value_counts()
                home_public_data = [
                    {"name": "Home", "value": int(counts.get(True, 0))},
                    {"name": "Public", "value": int(counts.get(False, 0))}
                ]
            else:
                home_public_data = [{"name": "Home", "value": 0}, {"name": "Public", "value": 0}]

            result = {
                "global_average": round(float(global_average), 4),
                "providers": providers_list,
                "analytics": {
                    "charging_speed": speed_data,
                    "idle_fees": round(float(total_idle_fees), 2),
                    "time_analysis": time_data,
                    "top_cities": top_cities,
                    "map_locations": map_locations,
                    "vat_reclaimable": round(float(vat_reclaimable), 2),
                    "home_public_split": home_public_data
                },
                "is_mock": False
            }

            # Update cache
            self._cache = result
            self._cache_timestamp = datetime.utcnow()
            
            return result

        except Exception as e:
            print(f"Error in station service: {e}")
            traceback.print_exc()
            return self._get_mock_data()

    def _get_empty_analytics(self):
        return {
            "global_average": 0.0,
            "providers": [],
            "analytics": {},
            "is_mock": False
        }

    def _get_mock_data(self) -> Dict[str, Any]:
        """
        Returns comprehensive mock data for demonstration.
        """
        return {
            "global_average": 0.45,
            "providers": [
                {"name": "FastCharge Network", "average_price": 0.38},
                {"name": "EcoMove Stations", "average_price": 0.42},
                {"name": "CityPower Grid", "average_price": 0.55},
                {"name": "Highway Bolt", "average_price": 0.62},
            ],
            "analytics": {
                "charging_speed": [{"name": "Slow (<22kW)", "value": 12}, {"name": "Fast (22-50kW)", "value": 45}, {"name": "Rapid (>50kW)", "value": 23}],
                "idle_fees": 124.50,
                "time_analysis": [{"name": "Day (07-19)", "value": 65}, {"name": "Night (19-07)", "value": 15}],
                "top_cities": [
                    {"city": "Berlin", "sessions": 25},
                    {"city": "Munich", "sessions": 18},
                    {"city": "Hamburg", "sessions": 12}
                ],
                "map_locations": [
                    {"name": "Berlin Central", "lat": 52.5200, "lng": 13.4050, "sessions": 25, "avg_price": 0.45},
                    {"name": "Munich North", "lat": 48.1351, "lng": 11.5820, "sessions": 18, "avg_price": 0.55},
                    {"name": "Hamburg Port", "lat": 53.5511, "lng": 9.9937, "sessions": 12, "avg_price": 0.40},
                    {"name": "Frankfurt Airport", "lat": 50.1109, "lng": 8.6821, "sessions": 8, "avg_price": 0.60},
                    {"name": "Cologne City", "lat": 50.9375, "lng": 6.9603, "sessions": 15, "avg_price": 0.38}
                ],
                "vat_reclaimable": 450.20,
                "home_public_split": [{"name": "Home", "value": 10}, {"name": "Public", "value": 70}]
            },
            "is_mock": True
        }

station_service = StationService()
