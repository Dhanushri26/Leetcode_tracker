from flask import Flask, jsonify, render_template
from flask_cors import CORS
import requests
import json
import os
from dotenv import load_dotenv
import time

load_dotenv()
BASE_URL = os.getenv("BASE_URL", "https://leetcode.com")

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

def fetch_leetcode_profile(username: str):
    """
    Fetch LeetCode profile using GraphQL with proper headers and session
    """
    graphql_url = f"{BASE_URL}/graphql"
    
    # More comprehensive headers to mimic real browser
    headers = {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Accept": "*/*",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Origin": BASE_URL,
        "Referer": f"{BASE_URL}/{username}/",
        "Connection": "keep-alive",
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-origin",
        "sec-ch-ua": '"Not A(Brand";v="99", "Google Chrome";v="121", "Chromium";v="121"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"Windows"'
    }
    
    # Query to get user stats
    query = """
    query getUserProfile($username: String!) {
        matchedUser(username: $username) {
            username
            submitStats {
                acSubmissionNum {
                    difficulty
                    count
                    submissions
                }
            }
            profile {
                ranking
                reputation
            }
            submissionCalendar
        }
        recentSubmissionList(username: $username, limit: 20) {
            title
            titleSlug
            timestamp
            statusDisplay
            lang
        }
    }
    """
    
    payload = {
        "query": query,
        "variables": {"username": username},
        "operationName": "getUserProfile"
    }
    
    # Use session to maintain cookies
    session = requests.Session()
    
    try:
        # First, visit the profile page to get cookies
        profile_url = f"{BASE_URL}/{username}/"
        session.get(profile_url, headers={
            "User-Agent": headers["User-Agent"]
        }, timeout=10)
        
        # Small delay to avoid rate limiting
        time.sleep(0.5)
        
        # Now make GraphQL request with session cookies
        resp = session.post(graphql_url, json=payload, headers=headers, timeout=10)
        
        if resp.status_code != 200:
            return {"error": f"Failed to fetch profile for {username}, status {resp.status_code}", "details": resp.text[:200]}
        
        data = resp.json()
        
        if "errors" in data:
            return {"error": f"GraphQL error: {data['errors']}"}
        
        matched_user = data.get("data", {}).get("matchedUser")
        recent_subs = data.get("data", {}).get("recentSubmissionList", [])
        
        if not matched_user:
            return {"error": f"User {username} not found"}
        
        # Parse submission stats
        submit_stats = matched_user.get("submitStats", {}).get("acSubmissionNum", [])
        total_solved = sum(item["count"] for item in submit_stats)
        
        easy = next((item["count"] for item in submit_stats if item["difficulty"] == "Easy"), 0)
        medium = next((item["count"] for item in submit_stats if item["difficulty"] == "Medium"), 0)
        hard = next((item["count"] for item in submit_stats if item["difficulty"] == "Hard"), 0)
        
        return {
            "success": True,
            "username": username,
            "total_solved": total_solved,
            "easy_solved": easy,
            "medium_solved": medium,
            "hard_solved": hard,
            "ranking": matched_user.get("profile", {}).get("ranking"),
            "reputation": matched_user.get("profile", {}).get("reputation"),
            "recent_submissions": recent_subs[:10]
        }
        
    except requests.exceptions.Timeout:
        return {"error": "Request timeout - LeetCode took too long to respond"}
    except requests.exceptions.RequestException as e:
        return {"error": f"Network error: {str(e)}"}
    except Exception as e:
        return {"error": f"Parsing failed: {str(e)}"}


def fetch_leetcode_stats_alternative(username: str):
    """
    Alternative method using LeetCode's public API endpoint
    """
    url = f"https://leetcode-stats-api.herokuapp.com/{username}"
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
    
    try:
        resp = requests.get(url, headers=headers, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            return {
                "success": True,
                "username": username,
                "total_solved": data.get("totalSolved", 0),
                "easy_solved": data.get("easySolved", 0),
                "medium_solved": data.get("mediumSolved", 0),
                "hard_solved": data.get("hardSolved", 0),
                "ranking": data.get("ranking", "N/A"),
                "acceptance_rate": data.get("acceptanceRate", 0),
                "source": "leetcode-stats-api"
            }
        else:
            return {"error": f"Alternative API failed with status {resp.status_code}"}
            
    except Exception as e:
        return {"error": f"Alternative API error: {str(e)}"}


@app.route("/")
def root():
    return render_template('index.html')


@app.route("/api/leetcode/<username>", methods=["GET"])
def leetcode_lookup(username):
    # Method 1: Try direct GraphQL
    data = fetch_leetcode_profile(username)
    
    # Method 2: If GraphQL fails, try alternative API
    if "error" in data:
        print(f"Primary method failed: {data['error']}")
        print("Trying alternative API...")
        data = fetch_leetcode_stats_alternative(username)
    
    return jsonify(data)


if __name__ == "__main__":
    app.run(debug=True)