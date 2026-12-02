import json
import random
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app, follow_redirects=False)

def test_routes():
    print("--- 1. Testing AI Meal Analysis Endpoint ---")
    res = client.post("/ai/analyze-meal", json={"meal_description": "2 Bread Pakoras"})
    print("Status:", res.status_code)
    print("Response JSON:", json.dumps(res.json(), indent=2))
    assert res.status_code == 200
    assert "calories" in res.json()
    assert "protein" in res.json()

    print("\n--- 2. Testing Signup & Login ---")
    user_email = f"testuser_{random.randint(1000, 9999)}@example.com"
    signup_res = client.post("/auth/signup", json={
        "full_name": "Tanishq Test",
        "email": user_email,
        "password": "password123"
    })
    print("Signup Status:", signup_res.status_code)

    login_res = client.post("/auth/login", json={
        "email": user_email,
        "password": "password123"
    })
    print("Login Status:", login_res.status_code)
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    print("\n--- 3. Testing Dashboard Summary for New User ---")
    headers = {"Authorization": f"Bearer {token}"}
    dash_res = client.get("/dashboard/summary", headers=headers)
    print("Dashboard Summary Status:", dash_res.status_code)
    dash_data = dash_res.json()
    print("Dashboard Summary JSON:", json.dumps(dash_data, indent=2))
    assert dash_data["study_hours"] == 0.0
    assert dash_data["calories"] == 0.0
    assert dash_data["water_liters"] == 0.0

    print("\n--- 4. Testing AI Conversations Endpoint ---")
    conv_create_res = client.post("/ai/conversations", json={"module": "coach", "title": "Muscle Roadmap"}, headers=headers)
    print("Create Conv Status:", conv_create_res.status_code)
    conv_id = conv_create_res.json()["id"]

    msg_res = client.post(f"/ai/conversations/{conv_id}/messages", json={"content": "Suggest a chest workout"}, headers=headers)
    print("Message Send Status:", msg_res.status_code)
    print("AI Response:", msg_res.json()["reply"][:100], "...")

    get_convs_res = client.get("/ai/conversations?module=coach", headers=headers)
    print("Get Convs Status:", get_convs_res.status_code)
    assert len(get_convs_res.json()) >= 1

    print("\nALL API ENDPOINTS TESTED AND VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    test_routes()
