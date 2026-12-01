import json,sys
out=[]
for i,line in enumerate(open(sys.argv[1],encoding='utf8')):
    line=line.strip()
    if not line: continue
    parts=[p.strip() for p in line.split(' ; ')]
    b,n,t=parts[0],parts[1],parts[2]
    o={"i":len(out)+1,"b":b,"n":n}
    if ':' in t: t,g=t.split(':'); o["g"]=g
    o["t"]=t
    for p in parts[3:]:
        if '=' in p:
            k,v=p.split('=',1); o[k]=v
        else: o[p]=1
    if 'cat' in o: o['cat']=o['cat'].split(',')
    if t=='n' and 'g' not in o: print('MISSING G',b)
    out.append(o)
with open(sys.argv[2],'w',encoding='utf8') as f:
    f.write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False) for o in out)+'\n]\n')
print(len(out),'words', sum(1 for o in out if o['t']=='n'),'nouns')
