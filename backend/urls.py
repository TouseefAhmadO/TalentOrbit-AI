from hiring.google_sync import connection,callback
from hiring.dispatch import dispatch
from hiring.communications import feed, links, notices
from hiring.interviews import interviews, analytics
from hiring.accounts import auth
from hiring.organizations import team, organizations, invites, accept
from django.urls import path
from django.views.static import serve
from settings import BASE
from hiring.views import jobs,candidates,detail,summarize
dist = BASE.parent/'frontend'/'dist'
urlpatterns = [
    path('api/google/',connection),path('api/google/callback/',callback),path('api/dispatch/',dispatch),
    path('calendar/<str:token>.ics',feed),path('api/calendar/',links),path('api/notifications/',notices),
    path('api/interviews/',interviews),path('api/analytics/',analytics),
    path('api/organizations/',organizations),path('api/invites/',invites),
    path('api/accept/',accept),
    path('api/auth/<str:action>/',auth),path('api/team/',team),
    path('api/jobs/',jobs),path('api/candidates/',candidates),
    path('api/candidates/<int:pk>/',detail),path('api/summary/',summarize),
    path('',serve,{'path':'index.html','document_root':dist}),
    path('assets/<path:path>',serve,{'document_root':dist/'assets'}),
]
