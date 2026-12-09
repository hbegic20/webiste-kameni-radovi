import cv2, numpy as np
from skimage import segmentation, measure, feature
img=cv2.imread('/home/claude/assets/stepenice.png'); H,W=img.shape[:2]
mask=cv2.imread('mask.png',0)
L=cv2.cvtColor(img,cv2.COLOR_BGR2LAB)[:,:,0].astype(np.float32)
Ls=cv2.GaussianBlur(L,(3,3),0)
bh=cv2.morphologyEx(Ls,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
th=cv2.morphologyEx(Ls,cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
gx=cv2.Sobel(Ls,cv2.CV_32F,1,0); gy=cv2.Sobel(Ls,cv2.CV_32F,0,1); grad=np.hypot(gx,gy)
joint=((bh>8)|(th>16)).astype(np.uint8)
stone=((mask>0)&(joint==0)).astype(np.uint8)
stone=cv2.morphologyEx(stone,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
lab0=measure.label(stone,connectivity=1)
markers=np.zeros(lab0.shape,np.int32); k=0
for p in measure.regionprops(lab0):
    if p.area<180: continue
    if p.area>9000:   # split large blobs with distance peaks
        sub=(lab0==p.label).astype(np.uint8); dist=cv2.distanceTransform(sub,cv2.DIST_L2,5)
        pk=feature.peak_local_max(dist,min_distance=22,labels=sub,threshold_abs=6)
        if len(pk)>1:
            for (y,x) in pk:
                k+=1; cv2.circle(markers,(int(x),int(y)),5,k,-1)
            continue
    k+=1; markers[lab0==p.label]=k
markers[mask==0]=0
lab=segmentation.watershed(grad,markers,mask=mask>0)
print('pieces',lab.max())
np.save('lab.npy',lab)
vis=img.copy(); vis[segmentation.find_boundaries(lab)]=[0,0,255]
cv2.imwrite('ws.png',cv2.resize(vis,(441,784)))
cv2.imwrite('ws_crop.png',vis[600:1300,150:850])
