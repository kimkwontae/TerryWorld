"""Toy ponies, ice cream parlour and duck pond."""
from studio import *
from friends import person
from outdoors import canvas, sky
from park import shop
from scenery import tree, flower

FLAVORS = [('choco','985437',COCOA), ('berry','ff8ea5',RED),
           ('vanilla','fff2cc','9a5e32'), ('banana','ffdf48',CREAM),
           ('grape','b999ed',PURPLE), ('melon','96dc83',LEAF),
           ('orange','ffb237',ORANGE), ('mint','75dfcf',COCOA)]

def rosette(a,c):
    for i in range(6):
        with a.at(rz=i*60):a.ball(0,-12,0,16,23,13,c)
    a.ball(0,0,6,18,18,12,GOLD)

def emblem(a,k):
    if k==0:star(a,0,0,0,21)
    elif k==1:rosette(a,ROSE)
    else:
        for x in (-12,0,12):a.ball(x,abs(x)*.45,0,25,26,16,WHITE)

def pony(a,k):
    coat,mane,tack=[(WHITE,'ff9873',RED),('ffbe88','c15a52',PURPLE),('bd7149','603544',BLUE)][k]
    for z in (-24,24):
        for x in (-46,46):
            xx=x+(15 if z>0 else -15)
            a.rod((x,14,z),(xx,68,z),24,coat)
            a.drum(xx,68,z,29,17,29,mane,6)
            a.drum(xx,60,z,29,7,29,GOLD)
    for i in range(5):a.ball(-68-i*9,-7+i*i*3,-2,44,38,30,mane)
    a.ball(0,0,0,162,82,84,coat)
    a.ball(-4,-22,0,90,75,98,tack)
    a.box(-4,-42,0,87,20,80,GOLD,10)
    with a.at(-12,-8,49,s=.85):emblem(a,k)
    a.rod((43,-11,0),(64,-66,0),68,coat)
    for i in range(5):a.ball(16+8*i,-34-16*i,1,38,36,58,mane)
    with a.at(75,-81,0,ry=-16):
        for z in (-19,19):
            a.ball(-15,-42,z,23,43,16,coat,rz=-20)
        a.ball(0,0,0,97,87,83,coat)
        a.ball(32,19,0,70,49,68,'ffd1bb')
        a.ball(56,14,21,8,10,8,COCOA)
        a.ball(9,-5,40,13,17,8,INK)
        a.ball(11,-9,44,4,5,4,WHITE)
        a.ball(4,9,40,18,9,5,BLUSH)
        a.ball(0,-36,15,60,29,52,mane,rz=-12)
        a.drum(31,13,0,15,56,73,tack,6,rz=66)
        a.path([(27,13,36),(-20,34,42),(-54,40,46)],5,tack)
        a.ball(27,13,38,14,14,9,GOLD)

def duck(a,rider=False,baby=False):
    if rider:
        with a.at(-19,-143,-5,s=.56,ry=15):person(a,'terri',wave=1)
    if baby:
        a.ball(14,-3,0,167,108,133,SUN)
        a.ball(-55,-22,0,75,42,63,SUN,rz=32)
        a.ball(3,-2,57,93,58,29,GOLD,rz=13)
        a.ball(5,-10,68,72,47,16,CREAM,rz=18)
    else:
        a.box(0,0,0,207,68,110,SUN,34)
        a.box(-24,-33,0,150,22,102,ORANGE,10)
        a.box(-24,-41,0,132,13,85,TEAL,6)
        a.box(-84,-51,0,22,59,84,RED,10)
        a.box(0,18,0,207,12,112,WHITE,6)
        a.box(0,29,0,187,13,94,TEAL,6)
        a.ball(-16,-3,51,90,46,23,GOLD,rz=8)
        star(a,-10,-3,64,15,WHITE)
    a.ball(70,-33,0,65,94,87,SUN)
    with a.at(57 if baby else 74,-71,0,ry=-18,s=1.27 if baby else 1):
        a.ball(0,0,0,95,92,94,SUN)
        a.ball(43,12,0,60,25,63,ORANGE)
        a.ball(12,-6,45,14,18,9,INK)
        a.ball(15,-10,49,5,6,4,WHITE)
        a.ball(0,10,46,20,11,4,ROSE)
        if not baby:
            a.drum(-6,-42,0,71,11,71,BLUE)
            a.drum(-6,-52,0,54,19,54,WHITE,6)
            a.drum(-6,-55,0,56,8,56,RED)
        else:a.ball(-8,-42,0,19,33,20,GOLD,rz=-27)

def cone(a):
    a.drum(0,57,0,55,114,55,'da8238',6,t=-.83)
    for h in range(0,110,13):
        w=101-h*.8
        a.drum(0,h,0,w+2,6,w+2,TAN)
    for i in range(13):
        with a.at(ry=i*360/13):a.rod((0,0,49),(0,107,6),4,TAN)
    a.drum(0,3,0,105,17,105,CREAM,5)

def scoop(a,k):
    _,c,d=FLAVORS[k]
    a.ball(0,0,0,120,103,113,c)
    for i in range(12):
        with a.at(ry=i*30):a.ball(0,26,48,34,27,28,c)
    for x,y,z in [(-32,-20,40),(11,-34,39),(38,-8,43),(-41,7,41),(14,11,54)]:
        a.box(x,y,z,10 if k!=2 else 4,9,8,d,2 if k==0 else 5,rz=x)
    with a.at(0,-5,57,s=.93):
        if k==0:
            with a.at(rz=18):
                a.box(0,0,0,44,46,11,'562a24')
                for x in (-10,10):
                    for y in (-10,10):a.box(x,y,6,18,19,7,'793b28',3)
        if k==1:
            a.ball(0,0,0,41,48,24,RED,t=-.32)
            for x in (-12,0,12):a.ball(x,-20,8,13,24,10,LEAF,rz=x*5)
            for x in (-9,4,11):a.ball(x,x%7,12,4,6,3,MILK)
        if k==2:rosette(a,WHITE)
        if k==4:
            for n in range(3):
                for i in range(3-n):a.ball((i-1+n*.5)*17,-12+n*15,0,19,20,20,'703bc2')
            a.ball(4,-25,3,29,14,14,GREEN,rz=-31)
        if k==5:
            a.ball(0,0,0,50,51,39,LEAF)
            for angle in [-41,41]:
                for i in [-1,0,1]:
                    with a.at(0,0,20,rz=angle):
                        a.box(13*i,0,0,4,44-abs(i)*12,3,LIME)
            a.rod((0,-19,0),(4,-33,0),6,LEAF)
        if k==6:
            for z,w,col in [(0,53,'ed681b'),(4,47,MILK),(8,40,'ff9c18')]:
                a.drum(0,0,z,w,6,w,col,rx=90)
            for n in range(4):
                a.box(0,0,13,39,3,2,WHITE,rz=n*45)
        if k==7:
            for i in (-1,1):
                a.ball(13*i,-5,1,24,45,16,'229764',rz=i*36)
                a.rod((0,18,9),(20*i,-14,9),3,MINT)
            a.box(14,17,11,15,15,8,'733929',3,rz=-13)
        if k==3:
            a.path([(-21,-12,0),(-13,2,0),(0,10,0),(14,10,0),(23,7,0)],15,'ffae14')
            a.path([(-21,-17,1),(-13,-3,1),(0,5,1),(14,6,1),(23,5,1)],11,'fff664')
            a.ball(-21,-21,0,9,9,9,OAK)

def sundae(a):
    cone(a)
    for k in range(2):
        with a.at(0,-33-69*k,0):scoop(a,k)

def landmark(a,key):
    if key=='ice-cream':
        with a.at(-16,0,-15,s=.86):shop(a,TEAL,'ffd3c7')
        with a.at(38,-42,37,rz=9,s=.51):sundae(a)
    if key=='carousel':
        a.drum(0,-5,0,178,15,135,RED)
        a.drum(0,-11,0,181,6,136,GOLD)
        for x in (-62,0,62):a.drum(x,-54,-5,10,93,10,GOLD)
        a.drum(0,-103,0,117,37,91,RED,t=.56)
        for i in range(16):
            with a.at(ry=i*22.5):
                a.ball(0,-90,75,37,25,26,RED if i%2 else WHITE)
        star(a,0,-110,67,16)
        with a.at(0,-35,72,s=.41):pony(a,0)
    if key=='duck-boat':
        a.drum(0,-4,0,196,14,145,SKY,6)
        with a.at(-12,-29,1,s=.72):duck(a)

def toys():
    a=Scene(384,448)
    with a.at(192,14,0,s=1.7,ry=16):person(a,'terri',riding=True)
    a.save('pony-rider')
    a=Scene(384,448)
    with a.at(192,14,0,s=1.7,ry=16):person(a,'terri',wave=1)
    a.save('terri-wave')
    for k in range(3):
        a=Scene(464,400)
        with a.at(216,240,0,rx=-7,ry=-6,s=1.56):pony(a,k)
        a.save('pony-'+str(k))
        a=Scene(128,128)
        with a.at(64,64,0,s=2.3):emblem(a,k)
        a.save('charm-'+str(k))
    for key in ('duck-boat','duck-rider','duck-baby'):
        a=Scene(448,400)
        with a.at(182,302 if key=='duck-rider' else 254,0,rx=-8,ry=-9,s=1.62):
            duck(a,key=='duck-rider',key=='duck-baby')
        a.save(key)
    a=Scene()
    with a.at(128,148,0,s=.92):sundae(a)
    a.save('ice-cream')
    a=Scene(168,184)
    with a.at(84,12,0,rx=-6,s=1.42):cone(a)
    a.save('waffle')
    for k,(key,c,_) in enumerate(FLAVORS):
        a=Scene(208,180)
        with a.at(104,98,0,s=1.52):scoop(a,k)
        a.save('scoop-'+key)
        a=Scene(300,225)
        with a.at(150,116,0,rx=-32):
            a.box(0,0,0,276,95,186,'c3dfef',30,t=-.08)
            a.box(0,-25,0,291,41,197,WHITE,19)
            a.box(0,-40,0,266,35,174,c,17)
            for x in range(-2,3):a.ball(x*49,-55,0,64,21,147,c)
        a.save('tub-'+key)
    a=Scene(256,192)
    a.rod((65,117,0),(192,37,0),24,'b0cbe4')
    a.rod((134,72,1),(212,24,1),37,TEAL)
    a.ball(68,120,0,127,122,82,'c2dcec')
    a.ball(66,115,21,110,100,64,'839ebc')
    a.save('ladle')
    a=Scene(256,224)
    with a.at(128,122,0,rx=-15):
        for i in range(8):
            with a.at(ry=i*45):
                a.ball(0,0,55,54,59,117,ROSE,rx=23)
                a.ball(0,-11,32,47,49,86,PINK,rx=43)
        a.ball(0,-24,0,72,50,73,GOLD)
    a.save('lotus')
    a=Scene(200,192)
    a.ball(100,126,0,155,100,87,GREEN)
    a.ball(100,138,16,114,72,73,LIME)
    for x in [59,141]:
        a.ball(x,66,0,64,67,49,GREEN)
        a.ball(x,66,21,46,48,25,WHITE)
        a.ball(x,66,33,23,28,12,INK)
    a.path([(75,118,50),(100,126,56),(125,118,50)],6,INK)
    a.save('pond-frog')
    a=Scene(256,320)
    with a.at(128,238,0,rx=-13):
        a.drum(0,0,0,248,50,248,MILK,14)
        a.drum(0,-19,0,222,24,222,SKY)
        a.drum(0,-49,0,56,80,56,CREAM)
        a.drum(0,-92,0,144,29,144,MILK)
        for i in range(7):
            with a.at(ry=i*360/7):
                a.path([(0,-94,0),(0,-176,17),(0,-193,48),(0,-178,78),(0,-122,92)],13,'78d5ff')
                a.ball(0,-81,95,17,26,16,SKY)
        a.ball(0,-191,0,45,46,46,SKY)
    a.save('little-fountain')
    a=Scene(192,224)
    a.rod((88,196,0),(88,98,0),80,'ffcf98')
    for x,h in [(48,94),(84,26),(122,92),(157,113)]:
        a.rod((x,149,0),(x,h,0),35,'ffcf98')
    a.rod((19,108,0),(72,169,0),35,'ffcf98')
    a.box(95,191,0,108,48,55,MINT,18)
    a.save('help-hand')

def canopy(a,c):
    for i in range(-7,8):
        with a.at(640+132*i,0,0):
            dye=c if i%2==0 else WHITE
            a.box(0,-31,0,135,265,89,dye,22,rx=-18)
            a.box(0,96,39,134,74,71,dye,33)
            a.ball(0,104,73,21,21,14,MILK if i%2==0 else GOLD)

def sets():
    a=canvas()
    a.box(640,360,-870,1950,1180,180,'b3eee3')
    for i in range(-9,10):
        a.box(640+109*i,316,-770,107,703,22,['89dbcd','a5e7d6'][i%2])
    for x in [-92,345,952,1366]:
        a.box(x,330,-650,302,330,48,MILK,41)
        a.box(x,330,-620,268,301,48,SKY,27)
        for j in (-1,0,1):
            a.ball(x+54*j,249+abs(j)*22,-590,99,84,42,WHITE)
        a.box(x,330,-566,16,304,18,WHITE)
        a.box(x,349,-566,279,16,18,WHITE)
    canopy(a,ROSE)
    a.box(640,689,56,1900,478,99,'ffc9ac',28)
    a.box(640,486,111,1900,87,102,MILK,18)
    a.box(640,531,136,1900,12,97,'e5976b')
    for x in range(-260,1600,46):a.ball(x,745,121,50,50,24,MILK)
    a.save('scene-ice-cream')
    a=canvas()
    sky(a)
    a.box(640,559,-890,2000,527,244,'93dd71',48)
    for j in range(-12,13):
        x=640+j*81
        a.box(x,381,-592,56,150,37,MILK,18)
        with a.at(x,436,-438,s=1.4):flower(a,[RED,SUN,PINK][j%3])
    a.box(640,383,-619,2000,32,35,WHITE)
    canopy(a,RED)
    a.box(640,739,0,1970,454,90,'feb069',39)
    for j in range(-12,13):a.box(640+j*121,566,46,120,121,28,'ffcb83',7)
    a.box(640,742,84,1950,242,85,RED,24)
    for y in (626,701):a.box(640,y,125,1920,21,26,GOLD,9)
    for i in range(-13,14):a.ball(640+76*i,666,131,32,32,22,MILK)
    a.save('scene-carousel')
    a=canvas()
    sky(a)
    a.box(640,512,-914,2048,824,120,'a9dd70',56)
    for x in range(-246,1600,149):
        with a.at(x,134,-613,s=1.26):tree(a,[GREEN,LEAF,LIME][x%3])
    for i,(w,h,c) in enumerate([(1800,665,MILK),(1770,639,'21b9c2'),(1734,613,'62d8e6')]):
        a.box(640,414,-432+70*i,w,h,84,c,(338,338,41))
    for i in range(36):
        x,y=(i*413%1610)-165,(i*197%504)+159
        a.box(x,y,-186,46,6,5,'b3f7ef',3)
        a.box(x+25,y+12,-186,21,6,5,'b3f7ef',3)
    for i in range(-8,9):
        with a.at(640+i*102,110+(i%2)*11,-202,s=1.3):flower(a,[WHITE,ROSE,SUN][i%3])
    with a.at(1144,636,0,rx=-42):
        for j in range(7):a.box(0,0,-66+59*j,269,42,58,TAN if j%2 else 'ffd188',10)
        for x in (-116,116):
            a.drum(x,-16,-59,43,110,43,OAK)
            a.drum(x,-66,-59,53,22,53,MILK)
    a.save('scene-duck-boat')

def render():
    toys()
    sets()

if __name__=='__main__':
    from build import manifest
    compile_renderer()
    render()
    manifest()
