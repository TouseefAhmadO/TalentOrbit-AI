from hiring.models import Organization
org=Organization.objects.get(pk=int(__import__("os").environ["ORG_ID"]))
from hiring.models import Candidate, Job
from django.utils.timezone import now
from datetime import timedelta

jobs=[Job.objects.get_or_create(org=org,title=t, defaults={'location':l})[0] for t,l in [
    ('Product Designer','Remote'),('Frontend Engineer','Lahore'),('Backend Engineer','Remote'),('Product Manager','Karachi')]]
for i,name in enumerate(['Maya Chen','Omar Khan','Sofia Reyes','Liam Brooks','Hana Ali','James Wilson','Aisha Malik','Leo Park','Noah Ellis','Amelia Stone','Zara Ahmed','Ethan Cole','Sam Rivera','Nina Patel','Daniel Kim','Isla James','Adam Lee','Riya Shah']):
    j=[0,1,2,3,1,2,0,3,1,0,2,1,3,0,2,1,2,0][i]
    c,new=Candidate.objects.get_or_create(owner=None,email=name.lower().replace(' ','.')+'@example.com',job=jobs[j],defaults=dict(name=name,stage=['Applied','Screening','Interview','Offer','Hired','Rejected'][sum(i>=n for n in [6,10,13,15,17])],skills=['Figma, UX Research','React, TypeScript','Python, Django','Strategy, Analytics'][j]))
    if new:
        Candidate.objects.filter(pk=c.pk).update(applied=now().date()-timedelta(days=i//2))
