"""Little landmarks on the garden map, in the same light as the toys inside."""
from studio import *
from scenery import house
from friends import animal
from rides import engine, vehicle
from props import icon
from garden import plant
from produce import fish
from mart import cart
import midway


def shop(a, roof, wall=MILK):
    a.box(0,-42,0,122,84,82,wall,10)
    a.box(0,-85,0,139,18,96,roof,9)
    for x in [-39,0,39]:
        a.box(x,-29,42,33,57,8,WHITE,4)
        a.box(x,-29,47,26,50,6,'52bcd6',3)
    for i in range(-3,4):
        a.box(19*i,-68,48,20,21,43,roof if i%2 else WHITE,8,rx=-20)


def farm(a):
    with a.at(-26,-1,-17,ry=21,s=.66):
        house(a,RED)
    for i in [-1,1]:
        a.box(i*64,-15,25,51,8,7,MILK)
        for j in range(3):
            a.box(i*(44+j*19),-14,28,10,30,7,WHITE)
    with a.at(24,-102,29,ry=-8,s=.45):
        animal(a,'cow')


def rail(a):
    a.box(0,-2,6,190,8,65,OAK)
    for i in range(-6,7):
        a.box(i*14,-5,7,9,6,69,TAN)
    for z in [-16,32]:
        a.box(0,-9,z,193,5,6,NAVY)
    with a.at(-77,0,-21):
        a.rod((0,0,0),(0,-92,0),9,TEAL)
        a.drum(0,-91,0,43,17,43,RED,rx=90)
        a.drum(0,-91,9,35,4,35,WHITE,rx=90)
        a.path([(0,-102,13),(0,-91,13),(8,-87,13)],3,NAVY)
    with a.at(12,-8,5,ry=-13,s=.31):
        with a.at(-250,-370,0):engine(a)


def aquarium(a):
    a.drum(0,-4,0,185,24,125,BLUE,10)
    a.drum(0,-14,0,184,10,123,WHITE,5)
    a.drum(0,-18,0,169,9,112,'54dfed')
    for i in [-1,1]:
        for j in range(3):
            a.ball(i*(54+j*9),-30-j*11,14,16,48,14,[TEAL,MINT,'26bbc6'][j],rz=i*22)
        for x,y,r in [(71,85,15),(47,102,10)]:
            a.ball(i*x,-y,0,r,r,r,SKY)
    with a.at(-3,-61,13,ry=-12,rx=12,rz=-11,s=.58):fish(a,'tropical')
    star(a,49,-29,48,15,ROSE)


def cars(a):
    a.drum(0,-1,0,192,15,130,RED)
    a.drum(0,-8,0,188,11,127,NAVY)
    for side in [-1,1]:
        with a.at(62*side,-5,-24,rz=side*3):
            a.rod((0,0,0),(0,-85,0),5,WHITE)
            a.ball(0,-86,0,10,10,10,GOLD)
            for i in range(4):
                for j in range(3):
                    a.box(-side*(6+i*10),-76+10*j,0,10,10,4,NAVY if (i+j)%2 else WHITE,1)
    with a.at(0,-7,12,ry=-27,s=.66):
        midway.auto(a,RED)
        midway.driver(a,'terri')


def claw(a):
    a.box(0,-54,-23,119,104,41,'ad81e1',10)
    a.box(0,-57,0,99,95,5,SKY)
    for i in [-1,1]:a.box(i*56,-59,22,12,91,13,ROSE)
    a.box(0,-106,0,137,22,89,ROSE,10)
    a.box(0,-13,0,134,31,87,ROSE,9)
    for i in range(-3,4):a.ball(i*17,-105,44,10,10,7,MILK)
    a.rod((23,-99,21),(23,-86,21),5,NAVY)
    for i in (-1,1):
        a.path([(23,-86,21),(23+i*13,-77,21),(23+i*8,-68,21)],4,WHITE)
    with a.at(-10,-87,25,s=.31):animal(a,'teddy')
    a.box(0,-23,48,120,10,23,GOLD)
    a.ball(37,-29,51,15,12,13,TEAL)
    star(a,0,-110,55,15)


def kitchen(a):
    with a.at(-21,0,-22,ry=19,s=.9):shop(a,ORANGE)
    with a.at(23,-36,33,ry=-9,s=.51):icon(a,'cooking')
    for x in [8,41]:
        a.path([(x,-98,25),(x-4,-106,25),(x,-115,25)],6,WHITE)


def music(a):
    a.box(0,-22,0,182,36,100,PURPLE,14)
    a.box(0,-65,-31,158,87,37,'514196',15)
    for x in (-73,73):
        a.box(x,-63,1,39,84,41,TEAL,9)
        for y,r in [(-80,21),(-49,30)]:
            a.drum(x,y,23,r,7,r,NAVY,rx=90)
            a.drum(x,y,27,r*.55,7,r*.55,GOLD,rx=90)
    for i in (-1,1):
        a.ball(i*24-9,-69-i*7,12,40,30,22,SUN,rz=-20)
        a.box(i*24+4,-97-i*7,11,12,62,13,GOLD,4)
    a.box(4,-126,11,62,18,15,SUN,4,rz=-15)
    for i in (-1,1):star(a,i*62,-119,-6,15,ROSE)
    for i in range(-5,6):
        a.box(i*14,-27,46,13,27,37,WHITE,2)
        if i%7 not in [1,5]:a.box(i*14+6,-37,54,8,21,23,NAVY,2)

def coaster(a):
    a.drum(0,0,0,206,16,100,TEAL,6)
    for z in [-12,17]:
        pts=[]
        for i in range(25):
            x=i*8-96
            y=-72-45*sin(i*pi/11-.7)
            pts.append((x,y,z))
            if i%3==0:a.rod((x,0,z),(x,y,z),9,BLUE)
            if i%2==0 and z==17:a.rod((x,y,-12),(x,y,17),7,GOLD)
        a.path(pts,10,RED)
    for i in [9,13,17]:
        x,y,_=pts[i]
        with a.at(x+5,y-22,7,rz=28 if i<17 else 4):
            a.box(0,0,0,33,29,42,[ROSE,GOLD,RED][(i-9)//4],6)
            a.ball(0,-16,0,23,23,23,MILK)
            for dx in [-9,9]:a.ball(dx,14,20,11,11,7,NAVY)
    star(a,-53,-143,0,17)


def art(a):
    a.box(-15,-52,-6,106,85,11,OAK,7,ry=9)
    a.box(-15,-52,0,95,74,10,WHITE,5,ry=9)
    for i in [-1,1]:
        a.rod((-12,-107,-10),(i*58-12,0,0),9,TAN)
    for i,c in enumerate([ROSE,BLUE,SUN]):
        with a.at(34+17*i,-50,0,rz=(i-1)*10):
            a.drum(0,0,0,18,83,18,c)
            a.drum(0,-50,0,10,20,10,TAN,t=.73)
            a.ball(0,-60,0,6,11,6,c)
    with a.at(-6,-48,29,ry=-8,s=.52):icon(a,'drawing')


def blocks(a):
    for i,c in [(-1,TEAL),(1,BLUE)]:
        a.box(56*i,-30,0,43,62,60,c,5)
        a.drum(56*i,-78,0,34,41,41,ROSE,3,t=.8)
        a.box(56*i,-42,30,13,22,6,SKY)
    with a.at(0,-45,16,s=.53):icon(a,'blocks')
    a.rod((0,-87,0),(0,-119,0),5,WHITE)
    a.box(16,-110,0,32,17,6,RED)


def clinic(a):
    with a.at(-20,0,-9,ry=12):
        shop(a,TEAL,WHITE)
        a.drum(0,-88,50,59,16,59,WHITE,rx=90)
        for angle in [0,90]:a.box(0,-88,59,14,44,8,TEAL,4,rz=angle)
    with a.at(43,-70,32,ry=-17,s=.31):animal(a,'panda')


def mart(a):
    with a.at(-17,0,-18,ry=18):
        shop(a,RED)
        for x,c in [(-18,ORANGE),(6,RED),(30,GREEN)]:
            a.ball(x,-99,0,33,36,32,c)
            a.ball(x+6,-117,1,15,9,8,GREEN,rz=-14)
    with a.at(-21,-102,35,rx=11,s=.46):cart(a,True)


def greenhouse(a):
    a.box(0,-9,0,164,31,88,OAK,10)
    a.box(0,-20,0,176,15,98,TAN,6)
    for x in [-55,55]:
        with a.at(x,-52,0,s=.39,rz=x*.22):plant(a,'tulip')
    with a.at(0,-69,13,s=.48):plant(a,'sunflower')
    for x in range(-3,4):a.box(x*22,-11,51,14,29,8,MILK,4)


def police(a):
    with a.at(-18,0,-16,ry=10):
        a.box(0,-44,0,126,88,80,WHITE,10)
        a.box(0,-80,0,138,23,92,BLUE,9)
        a.box(0,-31,40,46,62,9,NAVY)
        for i in (-1,1):
            a.box(i*43,-41,41,23,37,8,SKY)
            a.drum(i*16,-101,0,30,24,28,RED if i<0 else BLUE,8)
        a.drum(0,-85,48,58,12,58,NAVY,rx=90)
        star(a,0,-85,58,21)
    with a.at(23,-31,32,ry=-20,s=.55):vehicle(a,'police')


def fire(a):
    with a.at(-21,0,-19,ry=12):
        a.box(0,-45,0,121,90,80,CREAM,8)
        a.box(0,-89,0,135,19,91,RED)
        a.box(0,-33,42,85,66,6,NAVY)
        for i in range(4):a.box(0,-66+i*7,45,86,7,6,TEAL,2)
        a.drum(0,-98,44,48,11,48,RED,rx=90)
        star(a,0,-98,53,17)
    with a.at(21,-37,23,ry=-23,s=.54):vehicle(a,'fire')


if __name__=='__main__':
    from festival import build_map
    compile_renderer()
    build_map()
