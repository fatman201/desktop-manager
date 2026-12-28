#!/usr/bin/env python3
# writes the update (update.json and page/) that installed programs download, into ../update or the folder given
import sys,os,json,hashlib,shutil,re
h=os.path.dirname(os.path.abspath(__file__));o=sys.argv[1] if len(sys.argv)>1 else h+'/../update';p=h+'/app/page';shutil.rmtree(o+'/page',ignore_errors=True);shutil.copytree(p,o+'/page')
f={os.path.relpath(os.path.join(d,x),p).replace(os.sep,'/'):hashlib.sha256(open(os.path.join(d,x),'rb').read()).hexdigest() for d,_,l in os.walk(p) for x in l}
v=re.search(r"VERSION='([\d.]+)'",open(p+'/js/settings.js',encoding='utf8').read())[1];json.dump({'version':v,'shell':1,'files':dict(sorted(f.items()))},open(o+'/update.json','w'),indent=1);print(v,len(f),'files')
