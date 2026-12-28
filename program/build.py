#!/usr/bin/env python3
# copies the page from ../src into app/page, with its fonts
import re,shutil,os,urllib.request
os.chdir(os.path.dirname(os.path.abspath(__file__)));S='../src';P='app/page';shutil.rmtree(P,ignore_errors=True);shutil.copytree(S,P)
def r(f,a,b):
    s=open(f'{P}/{f}',encoding='utf8').read();assert s.count(a)==1,(f,a,s.count(a));open(f'{P}/{f}','w',encoding='utf8').write(s.replace(a,b))
# there is nothing to allow or to manage here
r('js/windows-app.js',"${b('wman', 'tune', 'Permissions')}</div>`;","</div>`;")
r('js/update.js','const EXE=false;','const EXE=true;')
i=open(P+'/index.html',encoding='utf8').read();m=re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)">',i);css='fonts/fonts.css'
os.makedirs('dl/fonts',exist_ok=True);os.makedirs(P+'/fonts')
def get(u,f):
    if not os.path.exists(f):
        q=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'});open(f,'wb').write(urllib.request.urlopen(q,timeout=30).read())
    return open(f,'rb').read()
t=get(m[1].replace('&amp;','&'),'dl/fonts/all.css').decode();out='';seen={}
for name,b in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',t,re.S):
    if name not in('latin','latin-ext'):continue
    u=re.search(r'url\((https:[^)]+)\)',b)[1];f=seen.setdefault(u,f'f{len(seen)}.woff2');get(u,'dl/fonts/'+f);shutil.copy('dl/fonts/'+f,P+'/fonts/'+f);out+=b.replace(u,f)+'\n'
open(P+'/'+css,'w').write(out);i=i.replace(m[0],f'<link rel="stylesheet" href="{css}">');i=re.sub(r'<meta name="claude:search"[^>]*>\n','',i);i=re.sub(r'<script type="application/json" id="claude-artifacts-manifest">.*?</script>\n','',i)
open(P+'/index.html','w',encoding='utf8').write(i);print(len(seen),'fonts',sum(os.path.getsize(P+'/fonts/'+x) for x in os.listdir(P+'/fonts'))//1024,'KB')
