"""The star express, boarding layers and the floating island on the launch screen."""
from studio import *
from scenery import pine, tree
from park import coaster


def seat(a):
    a.box(0,-85,-66,235,219,63,TEAL,29)
    a.box(0,-79,-32,207,183,38,MINT,16)
    a.box(0,16,0,244,61,150,NAVY,26)
    for x in (-115,115):
        a.box(x,-41,0,39,131,163,RED,17)
        a.box(x,-95,0,36,31,155,GOLD,14)


def nose(a):
    for x in (-94,94):
        a.drum(x,66,25,64,124,64,NAVY,8,rx=90)
        a.drum(x,66,90,39,13,39,SKY,4,rx=90)
        a.drum(x,66,98,19,11,19,MILK,rx=90)
    a.box(0,16,72,308,105,82,RED,28)
    a.box(0,51,77,314,21,91,TEAL,10)
    a.box(0,-26,70,312,28,89,GOLD,12)
    a.box(0,-51,75,235,21,22,NAVY,10)
    for x in [-119,119]:a.box(x,-38,75,20,44,22,NAVY,9)
    for i in (-1,1):
        a.box(i*94,8,115,69,18,10,WHITE,5,rz=-i*11)
        a.box(i*83,27,115,43,10,10,SUN,4,rz=-i*11)
    a.drum(0,5,114,91,20,91,WHITE,8,rx=90)
    a.drum(0,5,125,75,12,75,BLUE,rx=90)
    star(a,0,3,135,31)


def toys(castle):
    for name,parts in [('seat',[seat]),('front',[nose]),('car',[seat,nose])]:
        a=Scene(560,560)
        with a.at(280,346,0,rx=-10,ry=9 if name=='car' else 0,s=1.6):
            for part in parts:part(a)
        a.save('coaster-'+name,radius=17)
    for native in [False,True]:
        a=Scene(768,768) if native else Scene(1024,720)
        with a.at(384 if native else 512,456 if native else 500,0,s=.99 if native else 1.9,rx=-19,ry=-7):
            island(a,castle)
        if native:
            dest=ROOT/'android/app/src/main/res/drawable-nodpi'
            dest.mkdir(exist_ok=True)
            a.image(radius=18).save(dest/'terri_welcome.webp',quality=93,method=4)
        else:a.save('scene-welcome',radius=26)


def island(a,castle):
    for y,w,h,d,col in [(40,440,80,360,BLUE),(24,473,57,377,TEAL),
                        (14,482,32,386,MILK),(0,486,35,388,'83d998')]:
        a.drum(0,y,0,w,h,d,col,15)
    a.drum(0,-19,0,235,10,292,CREAM)
    with a.at(-20,-22,-28,s=0.93):castle(a)
    for i,x in enumerate([-188,-135,119,165,202]):
        with a.at(x,-20,-32-(i%2)*28,s=.56+.22*(i%2)):
            pine(a) if i%2 else tree(a)
    with a.at(113,-15,91,ry=25,s=.69):coaster(a)
    for x,z in [(-125,105),(-168,66),(-87,132),(38,155)]:
        with a.at(x,-16,z,s=.39):tree(a,'5cd3ad')
    for x,y,z,r in [(-177,-199,23,22),(124,-239,-7,18),(-105,-246,5,10),(175,-162,0,11)]:
        star(a,x,y,z,r)
