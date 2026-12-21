from datetime import timedelta

INVITE_LIFETIME = timedelta(days=7)
OAUTH_LIFETIME = timedelta(minutes=10)
MAX_RESUME_BYTES = 3_000_000
MAX_RESUME_PAGES = 5
MAX_RESUME_CHARS = 12_000
MIN_INTERVIEW_MINUTES = 10
MAX_INTERVIEW_MINUTES = 240
DISPATCH_SECONDS = 30
MAIL_BATCH_SIZE = 30
CALENDAR_BATCH_SIZE = 10
MAX_EMAIL_ATTEMPTS = 3
REFRESH_COOKIE = "hireflow_refresh"
REFRESH_PATH = "/api/auth/"
GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.app.created"
GOOGLE_CALENDAR_URL = "https://www.googleapis.com/calendar/v3/calendars"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
OAUTH_COOKIE = "hf_google_state"
GOOGLE_CALLBACK_PATH = "/api/google/callback/"
