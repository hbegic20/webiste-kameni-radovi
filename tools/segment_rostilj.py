import cv2, numpy as np, json
from skimage import segmentation, morphology, measure
img=cv2.imread('/home/claude/assets/rostilj.png'); H,W=img.shape[:2]
V=lambda pts: (np.array(pts)*2).astype(np.int32)
mask=np.zeros((H,W),np.uint8)
for poly in [[(382,40),(620,40),(620,86),(612,86),(612,150),(390,150),(390,86),(382,86)],
             [(390,150),(612,150),(745,262),(298,262)],
             [(266,255),(790,255),(790,282),(778,282),(778,522),(360,552),(280,548),(278,282),(266,282)],
             [(142,520),(285,516),(778,505),(885,500),(886,560),(860,560),(860,656),(215,752),(142,690)]]:
    cv2.fillPoly(mask,[V(poly)],255)
cv2.rectangle(mask,(522*2,668*2),(628*2,768*2),0,-1)   # beer crate stays real
L=cv2.cvtColor(img,cv2.COLOR_BGR2LAB)[:,:,0].astype(np.float32)
th=cv2.morphologyEx(L,cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
mort=(th>16).astype(np.uint8)
stone=((mask>0)&(mort==0))
stone=cv2.morphologyEx(stone.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
lab0=measure.label(stone,connectivity=1)
props=measure.regionprops(lab0)
markers=np.zeros_like(lab0)
k=0
for p in props:
    if p.area>=120:
        k+=1; markers[lab0==p.label]=k
lab=segmentation.watershed(L,markers,mask=mask>0)
print('pieces',lab.max())
np.save('lab.npy',lab); cv2.imwrite('mask.png',mask)
vis=img.copy(); b=segmentation.find_boundaries(lab); vis[b]=[0,0,255]
cv2.imwrite('ws.png',cv2.resize(vis,(1024,768)))
cv2.imwrite('ws_crop.png',vis[600:1150,1100:1700])
