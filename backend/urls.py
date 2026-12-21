from django.urls import path
from django.views.static import serve
from hiring.views.accounts import auth
from hiring.views.candidates import candidates, detail, jobs, summarize
from hiring.views.dispatch import dispatch
from hiring.views.google import callback, connection
from hiring.views.interviews import analytics, interviews
from hiring.views.notifications import feed, links, notices
from hiring.views.organizations import accept, invites, organizations, team
from settings import BASE, CLOUD

dist = BASE.parent / "frontend" / "dist"
urlpatterns = [
    path("api/google/", connection),
    path("api/google/callback/", callback),
    path("api/dispatch/", dispatch),
    path("calendar/<str:token>.ics", feed),
    path("api/calendar/", links),
    path("api/notifications/", notices),
    path("api/interviews/", interviews),
    path("api/analytics/", analytics),
    path("api/organizations/", organizations),
    path("api/invites/", invites),
    path("api/accept/", accept),
    path("api/auth/<str:action>/", auth),
    path("api/team/", team),
    path("api/jobs/", jobs),
    path("api/candidates/", candidates),
    path("api/candidates/<int:pk>/", detail),
    path("api/summary/", summarize),
    path("", serve, {"path": "index.html", "document_root": dist}),
    path("assets/<path:path>", serve, {"document_root": dist / "assets"}),
]

# Vercel serves these directly. Mirror only the known public files in local previews.
if not CLOUD:
    public_assets = (
        "orbit.svg",
        "social.jpg",
        "apple-touch-icon.png",
        "robots.txt",
        "sitemap.xml",
    )
    urlpatterns.extend(
        path(name, serve, {"path": name, "document_root": dist}) for name in public_assets
    )
