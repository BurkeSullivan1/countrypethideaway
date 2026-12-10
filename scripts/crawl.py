import urllib.request, urllib.parse, json, re, pathlib, datetime, concurrent.futures
from html.parser import HTMLParser
BASE='http://www.countrypethideaway.com/'
paths=['index.html']+[x+'/index.html' for x in ['Pet-Boarding','Pet-Suites','Dog-Pool','Pet-Grooming','Staff','Contact','Gallery']]+['assets/navbar.html','assets/footer.html','assets/js/main.js']
root=pathlib.Path('docs/sources'); root.mkdir(parents=True,exist_ok=True)
assets={}; pages=[]
class Parser(HTMLParser):
 def __init__(self,url): super().__init__(); self.url=url; self.text=[]; self.refs=[]; self.skip=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ['script','style']: self.skip+=1
  if tag=='img':
   for x in [a.get('src','')]+[s.strip().split(' ')[0] for s in a.get('srcset','').split(',')]:
    if x: self.refs.append(x)
  if tag=='link' and a.get('rel')=='stylesheet': self.refs.append(a.get('href',''))
 def handle_endtag(self,tag):
  if tag in ['script','style']: self.skip=max(0,self.skip-1)
 def handle_data(self,data):
  if not self.skip and data.strip(): self.text.append(data.strip())
def get(url): return urllib.request.urlopen(url,timeout=30).read()
def scrape(path):
 url=urllib.parse.urljoin(BASE,path); data=get(url); name=path.replace('/','__'); (root/name).write_bytes(data)
 text=data.decode('utf-8',errors='replace'); p=Parser(url); p.feed(text)
 (root/(name+'.txt')).write_text('\n'.join(p.text))
 refs=p.refs+re.findall(r'url\([\'\"]?([^\)\'\"]+)',text)
 for ref in refs:
  target=urllib.parse.urljoin(url,ref)
  if target.startswith(BASE): assets.setdefault(target,[]).append(url)
 pages.append({'url':url,'snapshot':str(root/name),'extracted':str(root/(name+'.txt')),'retrieved_at':datetime.datetime.now(datetime.timezone.utc).isoformat()})
for path in paths:
 try: scrape(path)
 except Exception as e: pages.append({'url':BASE+path,'error':str(e)})
for url in list(assets):
 if '.css' in url:
  try:
   data=get(url).decode(); (root/pathlib.Path(url).name).write_text(data)
   for ref in re.findall(r'url\([\'\"]?([^\)\'\"]+)',data):
    target=urllib.parse.urljoin(url,ref)
    if target.startswith(BASE): assets.setdefault(target,[]).append(url)
  except Exception: pass
manifest=[]
def download(item):
 url,sources=item
 if not re.search(r'\.(png|jpg|jpeg|gif|webp)(\?|$)',url,re.I): return
 path=pathlib.Path('public/images')/urllib.parse.urlparse(url).path.removeprefix('/assets/images/')
 try:
  path.parent.mkdir(parents=True,exist_ok=True); data=get(url); path.write_bytes(data)
  return {'source_url':url,'local_path':str(path),'source_pages':sources,'bytes':len(data),'retrieved_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'review_status':'owner reuse-rights and content approval pending'}
 except Exception as e: return {'source_url':url,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
 manifest=[x for x in ex.map(download,assets.items()) if x]
(root/'pages.json').write_text(json.dumps(pages,indent=2)); (root/'asset-manifest.json').write_text(json.dumps(manifest,indent=2))
print(f'Saved {len(pages)} sources and {len(manifest)} image records')
