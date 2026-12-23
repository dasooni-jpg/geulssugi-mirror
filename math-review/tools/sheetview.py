import sys,glob
from PIL import Image
out,w,cols,*pats=sys.argv[1:]; fs=[f for p in pats for f in sorted(glob.glob(p))]
ims=[Image.open(f).convert('RGB') for f in fs]; w=int(w);cols=int(cols)
ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]; h=max(i.height for i in ims)
S=Image.new('RGB',(cols*(w+8),-(-len(ims)//cols)*(h+8)),'#555')
for k,i in enumerate(ims): S.paste(i,(k%cols*(w+8),k//cols*(h+8)))
S.save(out); print(len(ims))
