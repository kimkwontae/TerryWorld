"""Moving ride parts, shared by the map, vehicles and panoramic views."""
from studio import *
from friends import person
import json

COLORS = dict(red=RED, blue=BLUE, gold=GOLD, mint=TEAL, pink=ROSE)


def stand(a):
    a.drum(0,-4,0,172,13,79,TEAL)
    a.drum(0,-12,0,155,9,73,CREAM)
    for z in (-14,14):
        for side in (-1,1):a.rod((side*55,-12,z),(0,-108,z),10,BLUE)
    a.drum(0,-108,22,42,12,42,RED,rx=90)
    star(a,0,-108,32,14)


def rim(a):
    for i in range(10):
        with a.at(rz=36*i):
            a.rod((0,0,0),(0,-88,0),4,WHITE)
            a.rod((0,-88,0),(51.73,-71.19,0),7,GOLD)
            a.ball(26,-79,0,9,9,9,WHITE)


def cabin(a,color):
    a.box(0,0,0,39,39,32,color,10)
    a.box(0,-3,0,39,21,34,SKY,9)
    a.box(0,-14,0,46,9,38,color,4)
    for side in [-1,1]:
        a.box(0,-3,side*17,3,19,3,MILK,1)
        a.box(-9,-5,side*17,7,3,2,WHITE,1,rz=-35)
        star(a,0,12,side*17,6)
    a.ball(0,-20,0,9,9,9,GOLD)


def wheel(a):
    stand(a)
    with a.at(0,-108,0):rim(a)
    for i in range(10):
        t=i*pi/5
        with a.at(88*sin(t),-108-88*cos(t),9):cabin(a,list(COLORS.values())[i%5])


def coach(a,color,guest):
    with a.at(0,-81,-7,s=.36,ry=50):person(a,guest,wave=1,riding=True)
    a.box(0,-20,0,74,37,58,color,12)
    a.box(0,-36,0,77,9,63,GOLD,4)
    a.box(-30,-41,0,14,24,59,color,6)
    for i in [-1,1]:
        for j in [-1,1]:
            a.drum(i*20,0,j*23,18,13,18,NAVY,rx=90)
            a.drum(i*20,0,j*30,9,4,9,GOLD,rx=90)
        star(a,1,-19,i*30,11)


def auto(a,color):
    # Radius 90 in studio space corresponds to 0.9 in bumper physics.
    a.drum(0,-33,0,180,28,180,NAVY,12)
    a.drum(0,-45,0,169,13,169,GOLD,6)
    a.box(0,-63,0,139,46,143,color,22)
    a.box(0,-75,0,141,9,136,WHITE,4)
    a.box(0,-86,0,136,23,137,color,11)
    a.box(0,-96,-10,104,21,88,NAVY,10)
    a.box(0,-104,-42,106,57,23,TEAL,11)
    a.box(0,-123,-42,107,16,25,MINT,7)
    for s in [-1,1]:
        a.drum(0,-77,s*70,54,8,54,WHITE,rx=90)
        a.drum(0,-77,s*75,46,8,46,BLUE,rx=90)
        star(a,0,-77,s*81,17)
        for j in [-1,1]:
            a.ball(s*46,-74,j*69,21,20,9,SUN if j>0 else ROSE)
            a.ball(s*46,-73,j*73,13,12,6,WHITE if j>0 else RED)
        a.box(s*68,-99,-2,14,20,91,color,7)
        with a.at(s*71,-77,0,ry=s*90):
            star(a,0,0,0,13,WHITE)
    a.rod((-53,-89,-45),(-53,-201,-60),4,MILK)
    a.ball(-53,-203,-60,17,17,17,GOLD)
    a.box(-70,-187,-56,32,19,5,color,3)
    a.box(-68,-187,-53,6,19,3,WHITE,1)
    a.drum(0,-114,34,55,8,55,NAVY,rx=38)
    a.drum(0,-118,37,34,9,34,GOLD,rx=38)


def driver(a,name):
    with a.at(0,-195,-13,s=.55):person(a,name,driving=True)


def parts():
    # Sample the same surfaces at lower resolution for small moving ornaments.
    scene=Scene()
    for grid in star_layers(4, 5):
        surface(scene,grid,WHITE)
    mesh=[grid[:,:-1].round(5).tolist() for grid,_ in scene.surfaces]
    (ROOT/'src/three/play/starMesh.json').write_text(json.dumps(mesh,separators=(',',':'))+'\n')
    result={}
    def export(key,draw,*args):
        a=Scene()
        with a.at(256,435,0,s=2):draw(a,*args)
        result[key]=a.model_parts()
    export('stand',stand)
    export('rim',rim)
    for i,(name,col) in enumerate(COLORS.items()):
        export('cabin-'+name,cabin,col)
        a=Scene(240,240)
        with a.at(120,126,0,rx=-9,s=4.5):cabin(a,col)
        a.save('wheel-'+name)
        if i<3:
            guest=['terri','kid','uncle'][i]
            export('coach-'+name,coach,col,guest)
            a=Scene(216,216)
            with a.at(108,182,0,rx=-9,ry=-12,s=2):coach(a,col,guest)
            a.save('coach-'+name)
        export('auto-'+name,auto,col)
        export('driver-'+name,driver,['terri','kid','uncle','racer','aunt'][i])
    a=Scene(360,360)
    with a.at(180,323,0,rx=-15,ry=-27,s=1.48):
        auto(a,RED)
        driver(a,'terri')
    a.save('bumper-toy')
    (ROOT/'src/three/play/rideModels.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
