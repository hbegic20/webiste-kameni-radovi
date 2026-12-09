from PIL import Image, ImageDraw, ImageFilter
import math
def hammer(angle, accent=(150,145,138), size=48, S=8):
    W=size*S; im=Image.new('RGBA',(W,W),(0,0,0,0)); d=ImageDraw.Draw(im)
    def rot(pts,cx,cy,a):
        r=math.radians(a); return [(cx+(x-cx)*math.cos(r)-(y-cy)*math.sin(r), cy+(x-cx)*math.sin(r)+(y-cy)*math.cos(r)) for x,y in pts]
    cx,cy=W*0.36,W*0.36; hw=W*0.075; a=-45+angle
    handle=rot([(cx-hw/2,cy),(cx+hw/2,cy),(cx+hw/2,cy+W*0.62),(cx-hw/2,cy+W*0.62)],cx,cy,a)
    d.polygon(handle,fill=(160,105,58,255),outline=(70,42,20,255),width=S)
    for t in (0.42,0.5,0.58): d.line(rot([(cx-hw/2,cy+W*t),(cx+hw/2,cy+W*t)],cx,cy,a),fill=(110,70,35,255),width=S)
    hl,hh=W*0.46,W*0.17
    d.polygon(rot([(cx-hl*0.62,cy-hh/2),(cx+hl*0.38,cy-hh/2),(cx+hl*0.38,cy+hh/2),(cx-hl*0.62,cy+hh/2)],cx,cy,a),fill=(58,54,50,255),outline=(20,18,16,255),width=S)
    face=rot([(cx-hl*0.62,cy-hh/2),(cx-hl*0.50,cy-hh/2),(cx-hl*0.50,cy+hh/2),(cx-hl*0.62,cy+hh/2)],cx,cy,a)
    d.polygon(face,fill=accent+(255,))
    fx=sum(p[0] for p in face)/4/S; fy=sum(p[1] for p in face)/4/S
    im=im.resize((size,size),Image.LANCZOS)
    sh=im.split()[3].point(lambda v:int(v*0.5)).filter(ImageFilter.GaussianBlur(1.2))
    base=Image.new('RGBA',im.size,(0,0,0,0)); base.paste((0,0,0,255),(1,2),sh); base.alpha_composite(im)
    return base,(round(fx),round(fy))
for name,ang,acc in [('cursor-hammer',0,(150,145,138)),('cursor-hammer-hit',35,(150,145,138)),('cursor-hammer-link',0,(232,98,44))]:
    im,hs=hammer(ang,acc); im.save(name+'.png'); print(name,hs)
prev=Image.new('RGBA',(300,100),(22,20,18,255))
for i,f in enumerate(['cursor-hammer.png','cursor-hammer-hit.png','cursor-hammer-link.png']):
    prev.alpha_composite(Image.open(f).resize((96,96),Image.NEAREST),(i*100,2))
prev.save('/tmp/cursors.png')
