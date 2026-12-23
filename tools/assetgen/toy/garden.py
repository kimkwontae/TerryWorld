"""Seed packet and collection pictures for Terri's greenhouse."""
from studio import *

def plant(a,k):
    if k in ('sunflower','tulip','dandelion'):
        a.rod((0,105,0),(0,-22,0),16,LEAF)
        for s in (-1,1):a.ball(s*34,64-s*9,0,42,89,20,GREEN,rz=s*53)
        if k=='tulip':
            for i in [-1,1,0]:
                a.ball(i*31,-41,4 if not i else 18,60,117,41,ROSE if i else RED,t=.25,rz=i*22)
        else:
            for j in range(15 if k=='sunflower' else 24):
                with a.at(0,-34,0,rz=j*(24 if k=='sunflower' else 15)):
                    a.ball(0,-56,0,36 if k=='sunflower' else 16,68,27,GOLD if j%2 else SUN)
            a.ball(0,-34,11,106,106,49,'99492d' if k=='sunflower' else GOLD)
            if k=='sunflower':
                for i in range(8):
                    with a.at(0,-34,0,rz=i*45):a.ball(0,-34,31,10,13,7,TAN)
    elif k=='pumpkin':
        a.rod((0,-40,0),(14,-94,0),21,LEAF)
        a.ball(-28,-75,0,75,36,20,GREEN,rz=-19)
        for i in range(9):
            with a.at(ry=i*40):a.ball(0,14,59,79,147,97,ORANGE if i%2 else 'ffa524')
    elif k=='radish':
        a.ball(0,27,0,108,166,106,WHITE,t=-.33)
        a.ball(0,-29,0,110,48,109,LIME)
        for i in [-1,0,1]:a.ball(i*29,-68,0,30,82,24,GREEN if i else LEAF,rz=34*i)
    elif k in ('sweet','potato'):
        a.ball(0,0,0,121,226,121,'b44868' if k=='sweet' else 'edb875',t=.12)
        for x,y in [(-13,42),(28,15),(-17,-37)]:a.ball(x,y,54,12,15,6,'8c3c56' if k=='sweet' else OAK)
    elif k=='peas':
        a.ball(0,0,0,97,225,66,LEAF)
        for i in [-1,0,1]:a.ball(0,i*58,31,62,61,53,LIME)
        for i in [-1,1]:a.ball(i*35,0,21,22,179,20,GREEN)
    elif k=='cucumber':
        a.ball(0,0,0,83,233,83,'47a849',t=.15)
        for i in range(-3,4):a.ball(14*(-1)**i,24*i,38-i*i,8,11,8,LIME)
    elif k=='spray':
        # Water tank, shoulder and neck
        a.drum(23,62,0,160,111,128,'00aff3',34,t=.05)
        a.ball(23,29,0,148,88,119,'32dbea')
        a.drum(23,1,0,65,59,60,'36dbeb',10,t=.3)
        a.ball(10,70,64,54,63,14,WHITE,t=.32)
        a.ball(10,74,71,26,28,6,'68d7fc')
        for x,y,z,d in [(-31,40,46,14),(-42,56,37,8),(51,68,60,14)]:
            a.ball(x,y,z,d,d,5,'a8f5ff')
        # Ribbed collar and a long squeeze lever separated from the neck
        a.drum(22,-28,0,76,37,72,GOLD,6)
        for j in range(16):
            with a.at(22,-28,0,ry=j*22.5):a.box(0,0,35,7,29,5,SUN,3)
        a.path([(-52,-75,0),(-58,-43,0),(-69,-19,0),(-86,1,0)],23,'ea293e')
        a.box(22,-61,0,62,49,55,RED,13)
        a.box(0,-87,0,172,60,62,'f7354b',23,rz=-3)
        a.box(9,-70,29,82,10,5,'ff7b80',3)
        with a.at(-90,-84,0,rz=90):
            a.drum(0,0,0,53,40,54,GOLD,7)
            for j in (-11,0,11):a.drum(0,j,0,56,5,57,SUN,2)
            a.drum(0,20,0,30,6,31,COCOA)
    elif k=='rain':
        for x,y,w in [(-59,-13,95),(3,-40,119),(58,-8,101)]:
            a.ball(x,y,0,w,w,w,WHITE)
        a.box(0,4,0,174,79,90,WHITE,36)
        face(a,0,-9,52,51,15)
        for x in (-57,0,57):a.ball(x,79,0,26,46,25,BLUE,t=.24,rz=17)

def render():
    for k in 'sunflower tulip pumpkin cucumber radish potato sweet dandelion peas spray rain'.split():
        a=Scene()
        with a.at(128,128,0,rx=-8,ry=20 if k=='spray' else -9,rz=34 if k in ('radish','potato','sweet','cucumber','peas') else 0):
            plant(a,k)
        a.save('garden-'+k)
