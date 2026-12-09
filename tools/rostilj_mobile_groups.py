import cv2, numpy as np, json
img=cv2.imread('/home/claude/assets/rostilj.png'); lab=np.load('lab.npy')
X0,Y0,CW,CH=280,60,1500,1460
S=390/CW
# cluster bricks: group by (row band 64px, x bin 170px) using each label's centroid
from skimage import measure
props=measure.regionprops(lab)
cl=np.zeros(lab.max()+1,np.int32); keys={}
for p in props:
    cy,cx=p.centroid
    k=(int(cy//64), int((cx + (int(cy//64)%2)*85)//170))
    cl[p.label]=keys.setdefault(k,len(keys)+1)
merged=cl[lab]
out=[]
for k in range(1,len(keys)+1):
    m=(merged==k).astype(np.uint8)
    if m.sum()<200: continue
    m=cv2.dilate(m,np.ones((3,3),np.uint8))
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    for c in cs:
        if cv2.contourArea(c)<150: continue
        c=cv2.approxPolyDP(c,2.5,True).reshape(-1,2)
        if len(c)<3: continue
        M=cv2.moments(c.astype(np.float32)); cx,cy=M['m10']/M['m00'],M['m01']/M['m00']
        vy=cy/2; ph=0 if vy>575 else 1 if vy>500 else 2 if vy>262 else 3 if vy>150 else 4
        out.append([[[round((x-X0)*S,1),round((y-Y0)*S,1)] for x,y in c],round((cx-X0)*S,1),round((cy-Y0)*S,1),ph])
out.sort(key=lambda q:(-int(q[2]/12),q[1]))
print('mobile pieces',len(out),sum(len(q[0]) for q in out))
json.dump(out,open('mpieces.json','w'),separators=(',',':'))
crop=img[Y0:Y0+CH,X0:X0+CW]
big=cv2.resize(crop,(780,int(780*CH/CW)),interpolation=cv2.INTER_AREA)
cv2.imwrite('/home/claude/assets/rostilj-m.jpg',big,[cv2.IMWRITE_JPEG_QUALITY,86])
mask=cv2.imread('mask.png',0)[Y0:Y0+CH,X0:X0+CW]; mk=cv2.resize(mask,(big.shape[1],big.shape[0]))>127
g=cv2.cvtColor(big,cv2.COLOR_BGR2GRAY); gh=big.astype(np.float32); gh[mk]=np.stack([g[mk]]*3,1)*0.2+np.array([18,20,22])*0.5
cv2.imwrite('/home/claude/assets/rostilj-m-ghost.jpg',gh.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,86])
print(big.shape)
vis=cv2.resize(crop,(780,int(780*CH/CW)))
for q in out:
    cv2.polylines(vis,[(np.array(q[0])*2).astype(np.int32)],True,(0,0,255),1)
cv2.imwrite('mchk.png',vis)
