import os
import base64
import time
import requests
from dotenv import load_dotenv

load_dotenv()

TOKEN_URL = "https://e-mobilio.evc-net.com/oauth/v2/token"
CLIENT_ID = os.getenv("CLIENT_ID")
CLIENT_SECRET = os.getenv("CLIENT_SECRET")

class AuthService:
    def __init__(self):
        self._access_token = None
        self._token_expires_at = 0

    def get_headers(self):
        token = self.get_token()
        return {
            "Authorization": f"Bearer {token}",
            "Accept": "application/json"
        }

    def get_token(self):
        if self._access_token and time.time() < self._token_expires_at:
            return self._access_token

        return self._fetch_new_token()

    def _fetch_new_token(self):
        if not CLIENT_ID or not CLIENT_SECRET:
            raise ValueError("CLIENT_ID or CLIENT_SECRET not found in environment variables")
            
        try:
            # Construct Basic Auth header exactly as Postman
            raw_credentials = f"{CLIENT_ID}:{CLIENT_SECRET}"
            encoded_credentials = base64.b64encode(raw_credentials.encode("utf-8")).decode("utf-8")
            
            headers = {
                "Authorization": f"Basic {encoded_credentials}",
                "Content-Type": "application/x-www-form-urlencoded",
                "Connection": "keep-alive",
                "Accept-Encoding": "gzip, deflate, br"
            }
            
            # Use data= as dict to send x-www-form-urlencoded
            response = requests.post(
                TOKEN_URL,
                data={"grant_type": "client_credentials"},
                headers=headers,
                timeout=10
            )
            
            if response.status_code != 200:
                print(f"DEBUG: Auth Request Failed with {response.status_code}")
                print(f"DEBUG: Request Headers: {response.request.headers}")
                print(f"DEBUG: Request Body: {response.request.body}")
                print(f"DEBUG: Response Body: {response.text}")

            response.raise_for_status()
            data = response.json()
            
            self._access_token = data["access_token"]
            expires_in = data.get("expires_in", 3600)
            self._token_expires_at = time.time() + expires_in - 60 # Buffer of 60s
            
            return self._access_token
            
        except requests.RequestException as e:
            print(f"Error fetching token: {e}")
            raise

auth_service = AuthService()
