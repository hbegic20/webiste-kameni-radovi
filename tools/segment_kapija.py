import cv2, numpy as np, json
from skimage import segmentation, morphology, feature
img=cv2.imread('/home/claude/assets/kapija.jpg'); H,W=img.shape[:2]
mask=np.zeros((H,W),np.uint8)
cv2.rectangle(mask,(0,306),(84,434),255,-1)
cv2.rectangle(mask,(80,170),(380,434),255,-1)
cv2.rectangle(mask,(80,156),(120,170),255,-1); cv2.rectangle(mask,(340,156),(380,170),255,-1)
cv2.rectangle(mask,(376,281),(540,434),255,-1)
op=np.zeros_like(mask); cv2.rectangle(op,(136,245),(326,434),255,-1); cv2.ellipse(op,(231,251),(93,46),0,180,360,255,-1)
mask[op>0]=0
gray=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY).astype(np.float32)
th=cv2.morphologyEx(gray,cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
stone=((mask>0)&(th<=14))
stone=morphology.remove_small_objects(stone,max_size=12).astype(np.uint8)
dist=cv2.distanceTransform(stone,cv2.DIST_L2,3)
coords=feature.peak_local_max(dist,min_distance=6,labels=stone,threshold_abs=2.0)
markers=np.zeros_like(dist,np.int32)
for i,(y,x) in enumerate(coords): markers[y,x]=i+1
lab=segmentation.watershed(-dist,markers,mask=mask>0)
S=820/540
pieces=[]
for l in range(1,lab.max()+1):
    m=(lab==l).astype(np.uint8)
    if m.sum()<15: continue
    m=cv2.dilate(m,np.ones((2,2),np.uint8))
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    c=max(cs,key=cv2.contourArea)
    c=cv2.approxPolyDP(c,0.7,True).reshape(-1,2)
    if len(c)<3: continue
    M=cv2.moments(c.astype(np.float32)); 
    if M['m00']==0: continue
    cx,cy=M['m10']/M['m00'],M['m01']/M['m00']
    pieces.append({'pts':[[round(x*S,1),round(y*S,1)] for x,y in c],'cx':round(cx*S,1),'cy':round(cy*S,1)})
# build order: bottom rows first (bands of 22px in source), left to right
pieces.sort(key=lambda p:(-int(p['cy']/(22*S)), p['cx']))
print(len(pieces), sum(len(p['pts']) for p in pieces))
json.dump(pieces,open('pieces.json','w'))
# base images
mk=mask>0
ghost=img.copy().astype(np.float32)
g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
ghost[mk]=np.stack([g[mk]]*3,1)*0.22+np.array([18,20,22])*0.5
cv2.imwrite('/home/claude/assets/kapija-ghost.jpg',ghost.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
inp=cv2.inpaint(img,cv2.dilate(mask,np.ones((5,5),np.uint8)),9,cv2.INPAINT_TELEA)
cv2.imwrite('/home/claude/assets/kapija-empty.jpg',inp,[cv2.IMWRITE_JPEG_QUALITY,90])
both=np.hstack([ghost.astype(np.uint8),inp]); cv2.imwrite('cmp.png',both)
