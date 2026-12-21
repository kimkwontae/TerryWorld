"""Models grounded at the origin. Shared between the park, farm and moving train."""
from studio import *

def tree(a,c=GREEN):
    a.drum(0,-42,0,29,86,29,OAK,6,t=.2)
    for x,y,z,r in [(0,-130,0,95),(-32,-96,0,70),(32,-96,0,72),(0,-101,22,82)]:
        a.ball(x,y,z,r,r*1.12,r,c)
    for x,y,z in [(-22,-122,46),(35,-102,36),(-46,-89,34)]:
        a.ball(x,y,z,16,17,16,GOLD if c==GREEN else ROSE)

def pine(a):
    a.drum(0,-38,0,28,76,28,OAK)
    for i,c in enumerate([LEAF,'28b28a',MINT]):
        a.drum(0,-71-i*40,0,91-i*14,81,91-i*14,c,17,t=.64)

def house(a,c=RED):
    a.box(0,-51,0,138,102,115,MILK,10)
    a.box(0,-105,0,95,68,112,MILK,8,rz=45)
    a.box(38,-136,-31,24,62,24,OAK)
    a.box(38,-166,-31,32,12,32,CREAM)
    for i in (-1,1):
        a.box(i*39,-122,0,112,20,148,c,8,rz=43*i)
        a.box(i*39,-122,69,112,13,12,WHITE,5,rz=43*i)
        a.box(i*69,-56,2,8,48,47,TAN)
        a.box(i*74,-56,2,4,38,37,SKY)
        a.box(i*77,-56,2,3,40,5,WHITE)
    a.box(0,-40,60,63,80,8,TAN)
    a.box(0,-36,65,49,73,8,TEAL)
    a.ball(13,-33,71,9,9,9,GOLD)
    a.drum(0,-109,58,30,8,30,OAK,rx=90)
    a.drum(0,-109,63,21,5,21,SKY,rx=90)

def cactus(a):
    a.drum(0,-84,0,49,168,49,GREEN,24)
    for i in (-1,1):
        a.path([(0,-70+i*12,0),(i*46,-70+i*12,0),(i*46,-104+i*17,0)],30,GREEN)
    star(a,0,-165,6,18,ROSE)
    face(a,0,-103,24,25,7)

def snowman(a):
    a.ball(0,-50,0,109,103,109,WHITE)
    a.ball(0,-119,0,93,84,93,WHITE)
    a.drum(0,-87,0,99,23,99,RED,10)
    a.box(25,-67,39,23,52,13,RED)
    a.ball(0,-149,0,96,67,96,TEAL)
    a.drum(0,-148,0,106,18,106,MINT,9)
    a.ball(0,-186,0,27,27,27,RED)
    face(a,0,-122,41,32,9)
    a.ball(0,-116,48,11,12,33,ORANGE)

def ferris(a):
    a.box(0,-7,0,132,16,69,TEAL)
    for z in (-15,15):
        for i in (-1,1):a.rod((i*50,-10,z),(0,-110,z),12,BLUE)
    for j in range(10):
        with a.at(0,-110,0,rz=j*36):
            a.rod((0,0,0),(0,-80,0),5,WHITE)
            a.rod((0,-80,0),(47,-64.72,0),8,GOLD)
            a.ball(25,-72,4,8,8,8,WHITE)
            with a.at(0,-80,10,rz=-j*36):
                c=[RED,TEAL,GOLD,ROSE,BLUE][j%5]
                a.box(0,0,0,32,35,31,c,10)
                a.box(0,-3,0,30,16,33,SKY,6)
                a.box(0,-15,0,37,9,36,c,4)
    a.drum(0,-110,23,50,18,50,RED,6,rx=90)
    star(a,0,-110,34,16)

def circus(a):
    a.drum(0,-43,0,146,86,146,MILK,8)
    for i in range(10):
        with a.at(ry=i*36):
            a.box(0,-44,69,22,79,9,RED)
    a.drum(0,-111,0,100,84,100,RED,6,t=.85)
    a.drum(0,-112,0,102,26,102,WHITE,3,t=.26)
    a.drum(0,-82,0,181,17,181,GOLD,8)
    a.box(0,-32,74,43,68,12,PURPLE,6)
    a.drum(0,-166,0,7,40,7,OAK)
    a.box(19,-183,0,39,22,6,TEAL)
    star(a,0,-88,91,16)

def mushroom(a):
    a.drum(0,-45,0,77,90,77,MILK,18,t=.19)
    a.ball(0,-105,0,174,111,174,RED,t=.32)
    face(a,0,-39,39)
    for i in range(8):
        with a.at(ry=45*i):a.ball(0,-125,69,31,33,14,WHITE,rx=32)
    a.ball(0,-159,0,50,6,50,WHITE)

def flower(a,c=WHITE):
    for i in range(5):
        with a.at(ry=72*i):a.ball(0,-4,10,13,10,17,c)
    a.ball(0,-9,0,14,11,14,GOLD)

def render():
    for model in (tree,pine,house,cactus,snowman,ferris,circus,mushroom):
        a=Scene()
        with a.at(128,229,0,rx=-17,ry=28 if model in (house,circus) else -14,s=1.06):model(a)
        a.save('bg-'+model.__name__)
        if model==ferris:a.save('icon-park')
    for i in range(2):
        a=Scene()
        for j,(x,y,w) in enumerate([(114,134,145),(183,178,101),(64,194,94)]):
            a.box(x,y,70*j,w,w*(1.2 if i else .78),w,['70a5c1','9289c5','8bbad3'][j-i],w*.33,rx=-19,ry=30,rz=15-j*14)
        a.save('decor-rock-'+('ab'[i]))
    for i,c in enumerate((TEAL,GREEN,'fc838a')):
        a=Scene()
        for j in range(-2,3):
            with a.at(128,238,j*10,rz=j*16):
                h=213-abs(j)*36
                a.path([(sin(t*.6+j)*8,-t*h/13,0) for t in range(14)],20,c)
                for t in (4,7,10):
                    a.ball((-1)**t*14,-t*h/13,0,23,53,20,c,rz=(-1)**t*38)
        a.save('decor-seaweed-'+'ace'[i])
