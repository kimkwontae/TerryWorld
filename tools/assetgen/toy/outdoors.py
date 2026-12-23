"""Outdoor dioramas. Extra scenery beyond the safe area supports phones and tablets."""
from scenery import *
import random

def canvas():
    a=Scene(1792,960)
    a.origin=np.array([256.,120.,0.])
    return a

def sky(a,train=False):
    if not train:
        a.ball(640,850,-4900,8600,2120,2880,'89dfff')
    for x,y,s in [(-125,83,1.2),(227,83,.9),(810,64,.55),(1340,94,1.25),(364,95,.46)]:
        with a.at(x,y,-2800,s=s):
            for dx,dy,r in [(-42,4,54),(0,-12,86),(49,4,53)]:
                a.ball(dx,dy,0,r,r,r,WHITE)
            a.box(0,9,0,154,46,56,WHITE,23)
    with a.at(1055 if train else 955,95,-2700):
        a.ball(0,0,0,108,108,108,SUN)
        face(a,0,0,53,32,9)
        for i in range(10):
            with a.at(rz=i*36):a.ball(0,-70,0,10,21,10,GOLD)
    if train:return
    for i in range(12):
        a.ball(i*178-310,321,-1920+i*10,455,300+(i%3)*64,356,
               ['a2e6c3','7ad9b6','a8e5ac'][i%3])

def tiles(a,colors,size=157,angle=45):
    a.box(0,49,0,3300,60,3300,colors[0])
    with a.at(ry=angle):
        for i in range(-10,11):
            for j in range(-10,11):
                x,y=(i-j)*size*.707,(i+j)*size*.354
                if abs(x)<1150 and abs(y)<640:
                    a.box(i*size,21,j*size,size,42,size,colors[(i+j)%len(colors)],4)

def garden(a,park):
    sky(a)
    rand=random.Random(29)
    horizon=260 if park else 210
    with a.at(640,horizon,0,rx=-30):
        a.box(0,56,660,2450,90,1380,'97d863',30)
        for i in range(-9,10):
            for j in range(-9,10):
                x,z=(i-j)*112,(i+j)*112
                if abs(x)>1020 or z<0 or z>1350:continue
                c=['99d96c','a0dd70'][(i+j)%2] if park else ['ace57e','a7e17a'][(i+j)%2]
                if park and (i in [2,3] or j in [2,3]):c='ffd991'
                with a.at(x,0,z,ry=45):
                    a.box(0,20,0,158.9,40,158.9,c,3)
                    if (abs(x)>480 or z>920) and c!='ffd991':
                        for k in range(2):
                            with a.at(rand.randint(-60,60),0,rand.randint(-55,55),s=rand.uniform(.4,1)):
                                flower(a,rand.choice([WHITE,PINK,SUN]))
        for x in range(-940,951,74):
            a.ball(x,-20,-43,148,80+(x%39),114,'60c786')
        for side in (-1,1):
            for x,z,s in [(732,85,1.35),(630,540,1.1),(525,950,1.4),(872,677,1.7),(418,1100,1.2)]:
                if not park and z>600:continue
                with a.at(side*x,0,z,ry=-side*32,s=s if park else s*.64):
                    pine(a) if x%2 else tree(a,rand.choice([GREEN,'73c654','45c989']))
            for n in range(21):
                x=rand.randint(614,880) if n<12 else rand.randint(295,657)
                z=rand.randint(130,920) if n<12 else rand.randint(1080,1250)
                a.ball(x*side,-6,z,112,109,98,rand.choice([GREEN,'86cc54','3aca91']))
        if park:
            with a.at(-552,0,218,ry=21,s=1.52):ferris(a)
            with a.at(540,0,186,ry=-31,s=1.42):circus(a)
            for side in (-1,1):
                with a.at(388*side,0,640,ry=-side*36,s=1.02):
                    house(a,[ROSE,BLUE][int(side>0)])
                for k,c in enumerate((RED,SUN,TEAL)):
                    x=533*side+(k-1)*39
                    y=-176-(k%2)*41
                    a.rod((537*side,-28,810),(x,y,810),3,WHITE)
                    a.ball(x,y,810,49,61,51,c)
        else:
            with a.at(-518,0,27,ry=33,s=1.03):house(a)
            for x in [419,590,-674]:
                with a.at(x,0,6,s=.84):tree(a)
            for i in range(-7,8):
                a.box(i*72,-24,0,88,17,12,MILK)
                a.box(i*72,-22,8,17,51,15,WHITE)
            a.box(0,-5,808,1150,45,307,TAN,22)
            a.box(0,-28,808,1149,32,303,MILK,16)
    a.save('scene-park' if park else 'scene-farm',radius=47)

def terrizania(a):
    sky(a)
    with a.at(640,255,0,rx=-25):
        a.box(0,45,710,2460,90,1440,'96df7c')
        for i in range(-8,9):
            h=[152,198,123,165][i%4]
            a.box(i*135,-h/2,6,129,h,108,['93cbea','b9b3ef','87dbce'][i%3],14)
            for row in range(1,4):
                for x in (-34,0,34):a.box(i*135+x,32*row-h,60,18,21,5,MILK)
        for i in range(-7,8):
            for j in range(6):
                a.box(152*i,9,137+j*150,152,28,150,'ffdfaa' if (i+j)%2 else 'ffecbe',5)
        a.box(0,4,1150,2230,25,440,'7793ae')
        for i in range(-9,10):
            a.box(i*118,-10,1112,72,4,15,WHITE)
            a.box(i*118,-10,931,118,22,40,MILK if i%2 else GOLD)
        for side in (-1,1):
            with a.at(485*side,0,342,ry=-side*21):
                roof=TEAL if side<0 else RED
                a.box(0,-111,0,233,219,188,MILK,18)
                a.box(0,-219,0,258,39,209,roof,14)
                for x in (-78,0,78):
                    a.box(x,-146,94,55,56,10,WHITE,8)
                    a.box(x,-146,99,46,47,8,SKY,6)
                    a.box(x,-47,94,59,91,10,roof)
                    a.box(x,-46,99,50,81,8,'64c4e9')
                if side<0:
                    a.drum(0,-224,113,108,27,108,WHITE,8,rx=90)
                    for angle in (0,90):a.box(0,-224,130,23,74,15,TEAL,6,rz=angle)
                    a.box(0,-99,117,198,18,68,MINT,9)
                else:
                    star(a,0,-223,106,48)
                    for i in range(-4,5):
                        a.box(i*26,-99,117,27,30,70,RED if i%2 else WHITE,10,rx=-16)
            for x,z,s in [(711,348,1.25),(377,560,.87),(564,809,1.18),(808,870,1.4)]:
                with a.at(x*side,0,z,s=s):tree(a)
            for i in range(6):
                a.ball(side*(433+i*64),-18,853,105,91,83,GREEN if i%2 else LIME)
                with a.at(side*(433+i*64),-9,897,s=1.3):flower(a,ROSE if i%2 else WHITE)
    a.save('scene-terrizania',radius=45)

def hills():
    for name,colors in {
        'forest':('a2e6c3','7ad9b6','a8e5ac'),
        'village':('ffcf94','fcc6ae','ffdfa9'),
        'desert':('ffbf6b','f89f5e','ffcd8f'),
        'snow':('d4eafb','e3f9ff','b6dafa'),
        'terminal':('b6e6ae','91dba8','89dcbe'),
    }.items():
        a=Scene(1792,256)
        for i in range(12):
            a.ball(i*178-54,226,-1920+i*10,455,300+(i%3)*64,356,colors[i%3])
        with a.at(896,220,0,rx=-30):
            for i in range(-10,11):
                a.box(i*96,0,25,98,34,97,colors[i%2],10,ry=45)
        a.save('scene-hills-'+name)

def station(a):
    sky(a,True)
    with a.at(640,414,0,rx=-30):
        a.box(0,33,490,2400,70,956,'abc976')
        for i in range(-10,11):
            a.box(i*96,0,623,96,31,540,'ffda9b' if i%2 else 'ffe2ab',5)
            a.box(i*96,-14,397,94,9,23,GOLD,4)
        for i in range(-17,18):a.box(i*59,-10,318,42,19,92,OAK,6)
        for z in [288,347]:
            a.box(0,-23,z,2300,18,17,NAVY)
            a.box(0,-32,z,2300,8,19,'b3cfdf',4)
    a.save('scene-train',radius=44)

def render():
    for park in [True,False]:garden(canvas(),park)
    terrizania(canvas())
    station(canvas())
    hills()
