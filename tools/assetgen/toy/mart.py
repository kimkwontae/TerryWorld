"""Miniature grocery store and checkout toys."""
from outdoors import canvas, tiles
from studio import *

JADE='37c2a3'
CORAL='ff6655'

def market():
    a=canvas()
    with a.at(640,185,0,rx=-30):
        with a.at(z=610):tiles(a,['ffeaba','fff8e5'],174)
        for s in (-1,1):
            with a.at(ry=-45*s):
                a.box(s*800,-450,-22,1640,910,44,'a3eadb')
                a.box(s*800,-30,6,1640,62,25,JADE)
                for i in range(5):
                    with a.at(s*(184+i*348),0,0):
                        a.box(0,-190,34,340,382,67,WHITE,18)
                        a.box(0,-191,65,309,349,29,'ffdfad',14)
                        for j in range(3):
                            y=-38-j*108
                            a.box(0,y,104,334,23,132,CREAM,9)
                            for k in range(5):
                                x=58*(k-2)
                                c=[ROSE,MINT,GOLD,SKY,LILAC,RED][(i+j+k//3)%6]
                                if (j+i)%2:
                                    a.drum(x,y-48,111,46,71,46,c,10)
                                    a.drum(x,y-85,111,37,10,37,WHITE)
                                    a.drum(x,y-48,111,47,24,47,WHITE)
                                else:
                                    a.box(x,y-45,111,50,64,49,c,9)
                                    a.ball(x,y-44,136,30,28,4,WHITE)
                        a.box(0,-384,62,342,35,158,JADE,14)
                        for j in range(4):
                            a.box(85*j-127,-355,142,85,74,55,WHITE if j%2 else JADE,25)
    # A scalloped canvas awning and a string of warm lights.
    for i in range(-9,10):
        x=640+i*106
        a.box(x,-59,1770,106,269,142,WHITE if i%2 else JADE,45,rx=-12)
        a.ball(x,75,1810,24,24,25,SUN)
    a.save('scene-mart',radius=48)

def shelf():
    a=Scene(800,400)
    a.box(400,200,-91,780,388,89,JADE,42)
    a.box(400,197,-44,751,366,47,'f6c77f',22)
    for y in (100,278):
        a.box(400,y,-19,728,161,31,'fff2cb',15)
        a.box(400,y+72,8,739,31,135,'ffdf93',14,rx=-14)
        a.box(400,y+83,87,744,33,23,'f99d53',11)
        for x in (74,726):a.ball(x,y+83,100,14,14,8,MILK)
    a.save('mart-shelf')

def cart(a,full):
    with a.at(124,119,0,rx=-16,ry=-18,s=.93):
        for z in (-46,46):
            for x in (-56,66):
                a.drum(x,90,z,44,21,44,NAVY,6,rx=90)
                a.drum(x,90,z+10,23,9,23,SKY,4,rx=90)
            a.rod((-69,-35,z),(-51,68,z),12,'739ebd')
            a.rod((-51,68,z),(71,68,z),12,'739ebd')
            a.rod((-72,-25,z),(-96,-72,z),10,TEAL)
        a.rod((-99,-73,-59),(-99,-73,59),20,CORAL)
        a.box(11,32,0,163,18,118,JADE,9)
        for z in (-56,56):
            a.box(10,-30,z,187,19,14,JADE,7)
            for j in range(9):
                a.box(-68+19.5*j,1,z,13,66,11,JADE,5,rz=(j-4)*1.8)
        for x in [-76,96]:
            a.box(x,-30,0,18,19,121,JADE,8)
            for z in range(-44,50,22):a.box(x,0,z,14,76,14,JADE,6,rz=7 if x>0 else -7)
        star(a,10,0,68,31)
        if full:
            a.ball(-30,-55,0,56,130,60,'e99f50',rz=-24)
            for i in range(3):a.ball(-52+i*9,-103+i*20,22,35,10,12,CREAM,rz=-39)
            a.box(51,-48,-8,57,107,58,SKY,8,rz=16)
            a.box(65,-97,-8,54,18,59,WHITE,6,rz=16)
            a.ball(6,-45,19,79,80,63,RED)
            a.ball(15,-88,20,22,39,12,GREEN,rz=58)

def prop(a,k):
    if k in ('cart','icon'):
        cart(a,k=='icon')
        return
    with a.at(128,128,0,rx=-12,ry=-13):
        if k=='scale':
            a.box(0,84,0,180,36,132,TEAL,15)
            a.box(0,28,0,139,108,92,CORAL,26)
            a.drum(0,22,53,102,20,102,WHITE,9,rx=90)
            for i in range(-3,4):
                a.ball(37*sin(i*.59),22-37*cos(i*.59),64,7,7,6,NAVY)
            a.rod((0,22,66),(25,-4,66),8,RED)
            a.drum(0,-37,0,42,42,42,NAVY)
            a.drum(0,-68,0,212,41,164,SKY,16,t=-.14)
            a.drum(0,-85,0,212,14,164,WHITE,7)
        elif k=='tongs':
            with a.at(rz=27,s=.87):
                for side in [-1,1]:
                    a.rod((0,-96,0),(66*side,63,0),26,TEAL)
                    a.ball(side*68,67,0,52,90,61,CORAL,rz=-21*side)
                a.ball(0,-90,0,47,47,53,SUN)
        elif k=='scanner':
            a.box(18,42,0,62,144,61,NAVY,21,rz=-18)
            a.box(-15,19,0,37,43,35,CORAL,9,rz=-23)
            a.box(-10,-47,0,172,92,106,TEAL,29,rz=-9)
            a.box(-42,-39,0,136,97,113,WHITE,22,rz=-9)
            a.box(-51,-39,49,109,69,25,NAVY,12,rz=-9)
            a.box(-52,-39,64,87,12,9,'ff4853',4,rz=-9)
            a.ball(43,-62,53,19,19,9,LIME)
        elif k=='wallet':
            a.box(0,0,-10,211,134,46,'ca533f',21)
            for i,c in enumerate([BLUE,MINT,GOLD]):
                a.box((i-1)*33,-36-i*9,13+i*8,115,81,6,c,3,rz=(i-1)*11)
            a.box(0,20,44,218,135,34,CORAL,17)
            a.box(79,13,66,72,51,18,'cb493c',9)
            a.ball(61,13,77,24,24,8,GOLD)
            star(a,-19,22,67,36)
        elif k in ['milk','juice']:
            c=SKY if k=='milk' else ORANGE
            a.box(0,14,0,116,162,100,c,8)
            a.box(0,-66,0,116,73,73,WHITE,5,rx=45)
            a.box(0,-107,0,116,21,11,c,4)
            a.ball(0,12,50,85,85,10,WHITE)
            if k=='milk':
                face(a,0,14,55,36,11)
                for x in [-23,23]:a.ball(x,-20,55,23,20,8,NAVY)
            else:
                a.ball(0,18,58,58,58,12,ORANGE)
                a.ball(13,-12,56,16,36,10,LEAF,rz=58)
        elif k=='egg':
            for x,y in [(-45,17),(39,-7)]:a.ball(x,y,0,103,157,104,'ffdbad' if x<0 else WHITE,t=.2,rz=x*.33)
        elif k=='onion':
            a.ball(0,26,0,171,150,171,'f8b967',t=.13)
            a.drum(0,-46,0,50,69,50,'e3a34d',13,t=.58)
            for i in (-1,1):a.ball(i*13,-75,0,20,63,21,LIME,rz=27*i)
        elif k=='ham':
            a.drum(0,0,0,158,132,144,'d35245',21,rx=63)
            a.drum(0,32,62,141,18,131,PINK,8,rx=63)
            for x,y,z in [(-21,5,83),(24,38,71),(-28,55,62),(32,2,87)]:a.ball(x,y,z,21,15,11,MILK)
        elif k=='cake':
            a.drum(0,33,0,190,100,190,PINK,12)
            a.drum(0,36,0,191,20,191,CREAM,8)
            a.drum(0,-11,0,198,39,198,WHITE,17)
            for i in range(6):
                with a.at(ry=i*60):
                    a.ball(0,-47,62,35,41,35,RED,t=.17)
                    a.ball(0,-16,84,37,53,32,WHITE)
        elif k=='candle':
            a.drum(0,27,0,64,160,64,ROSE,9)
            for i in range(3):a.drum(0,72-i*44,0,65,17,65,WHITE,5)
            a.ball(0,-84,0,47,67,47,GOLD,t=.42)
        elif k=='cookies':
            for x,y,z in [(-31,-27,0),(32,30,40)]:
                a.drum(x,y,z,144,32,144,'e9a759',12,rx=90)
                for i in range(6):a.ball(x+42*sin(i*1.05),y+42*cos(i*1.05),z+16,19,21,12,COCOA)
                a.ball(x,y,z+16,21,24,12,COCOA)
        elif k in ('soap','wipes','towel'):
            if k=='towel':
                for i,c in enumerate([ROSE,CREAM,TEAL]):
                    a.box(0,55-50*i,0,186,48,121,c,22)
                    a.box(45,55-50*i,0,13,49,122,WHITE,6)
            else:
                a.box(0,21,0,186,98,111,PINK if k=='soap' else MINT,38)
                if k=='soap':
                    for x,y,d in [(-49,-45,52),(5,-72,39),(56,-36,34)]:a.ball(x,y,0,d,d,d,'a7eaff')
                else:a.box(0,-41,0,73,89,14,WHITE,6,rz=-16)
                face(a,0,22,57)
        elif k in ('shampoo','detergent'):
            c=PURPLE if k=='shampoo' else BLUE
            a.box(0,23,0,123,155,83,c,36)
            a.drum(0,-68,0,72,40,58,WHITE,10)
            if k=='shampoo':a.box(-15,-92,0,92,23,31,c,11)
            else:a.box(62,2,0,54,99,42,c,19)
            a.ball(0,22,42,81,81,9,WHITE)
            a.ball(0,21,47,39,49,7,SKY,t=.36)
        elif k in ('kibble','treat'):
            if k=='kibble':
                a.box(0,0,0,146,186,83,CORAL,22)
                for y in [-94,94]:a.box(0,y,0,149,16,64,GOLD,8)
                a.ball(0,0,42,123,123,12,WHITE)
            with a.at(z=53,rz=32,s=.62 if k=='kibble' else 1):
                a.box(0,0,0,158,55,44,TAN,20)
                for x in [-75,75]:
                    for y in [-22,22]:a.ball(x,y,0,61,61,48,TAN)
        elif k=='ball':
            a.ball(0,0,0,186,186,186,RED)
            a.ball(0,0,0,189,97,191,WHITE,rz=24)
            star(a,0,0,98,37)
        else:raise ValueError(k)

def render():
    for k in 'scale tongs cart icon scanner wallet milk juice egg onion ham cake candle cookies soap shampoo detergent towel wipes kibble treat ball'.split():
        a=Scene()
        prop(a,k)
        a.save('mart-'+k)
    shelf()
    market()
