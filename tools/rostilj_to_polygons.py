import cv2, numpy as np, json
img=cv2.imread('/home/claude/assets/rostilj.png'); lab=np.load('lab.npy'); mask=cv2.imread('mask.png',0)
S=960/2048
out=[]
for l in range(1,lab.max()+1):
    m=(lab==l).astype(np.uint8)
    if m.sum()<60: continue
    m=cv2.dilate(m,np.ones((3,3),np.uint8))
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    c=max(cs,key=cv2.contourArea); c=cv2.approxPolyDP(c,1.6,True).reshape(-1,2)
    if len(c)<3: continue
    M=cv2.moments(c.astype(np.float32))
    if M['m00']==0: continue
    cx,cy=M['m10']/M['m00'],M['m01']/M['m00']
    vy=cy/2
    ph='base' if vy>575 else 'counter' if vy>500 else 'firebox' if vy>262 else 'hood' if vy>150 else 'chimney'
    out.append({'pts':[[round(x*S,1),round(y*S,1)] for x,y in c],'cx':round(cx*S,1),'cy':round(cy*S,1),'ph':ph})
out.sort(key=lambda p:(-int(p['cy']/15), p['cx']))
print(len(out), sum(len(p['pts']) for p in out))
from collections import Counter; print(Counter(p['ph'] for p in out))
json.dump(out,open('pieces.json','w'),separators=(',',':'))
# assets 1280x960
big=cv2.resize(img,(1280,960),interpolation=cv2.INTER_AREA)
cv2.imwrite('/home/claude/assets/rostilj-1280.jpg',big,[cv2.IMWRITE_JPEG_QUALITY,88])
mk=cv2.resize(mask,(1280,960))>127
g=cv2.cvtColor(big,cv2.COLOR_BGR2GRAY)
ghost=big.astype(np.float32)
ghost[mk]=np.stack([g[mk]]*3,1)*0.2+np.array([18,20,22])*0.5
cv2.imwrite('/home/claude/assets/rostilj-ghost.jpg',ghost.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88])
cv2.imwrite('ghostprev.png',cv2.resize(ghost.astype(np.uint8),(640,480)))
