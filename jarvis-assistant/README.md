# JARVIS — AI Study Assistant

## Quick Start

### 1. Get a Free Gemini API Key
- Go to https://aistudio.google.com/apikey
- Click "Create API Key" (completely free, 60 requests/minute)
- Copy the key

### 2. Local Development
```bash
# Create .env file in backend/
cp .env.example backend/.env
# Edit backend/.env and add your GEMINI_API_KEY

# Install Python dependencies
cd backend
pip install -r requirements.txt

# Run the server
python app.py
```

### 3. Deploy to Render (Free)
1. Push code to GitHub
2. Go to render.com → New Web Service
3. Connect your GitHub repo
4. Add environment variable: GEMINI_API_KEY = your_key
5. Deploy!

### 4. Install as Mobile App (PWA)
- Open the deployed URL on your phone's browser
- Tap "Add to Home Screen" / Install prompt
- The app works like a native mobile app!
