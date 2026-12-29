"""Fairground cabinet and working farm sets. XY positions match Phaser's safe area."""
from studio import *
from indicators import gold_star
from scenery import tree, pine, flower
from outdoors import canvas, sky
from indoors import room
import random

def cabinet():
    a=canvas()
    room(a,'claw')
    with a.at(z=2200):
        # Rounded lacquer, recessed glass, two padded shelves and a prize chute.
        a.box(640,401,0,1170,615,182,'d53b69',68)
        a.box(640,387,82,1166,594,107,'ff738d',56)
        a.box(640,322,138,1088,421,53,'fffbdc',40)
        a.box(640,322,163,1058,397,35,'4eb6cf',29)
        a.box(640,330,177,1050,375,17,'a3e8f6',23)
        for i in range(13):
            x=164+i*79
            a.box(x,258,185,72,220,2,'acedef' if i%2 else 'b3f2fa',1)
            if i%2:gold_star(a,x,216+29*(i%4),188,18,'f7ffff')
        for i in range(14):
            a.ball(152+74*i,317+14*(i%3),190,123,101,16,'e3fbff')
        a.box(706,421,202,907,169,22,'7fc1da',12)
        a.box(706,361,215,909,57,18,'f2ffff',9)
        a.box(706,395,215,909,26,19,'48b7ce',7)
        a.box(706,463,223,909,104,20,'83dfe8',10)
        a.box(706,480,235,909,65,22,'d9fcfa',11)
        for j in range(2):
            a.box(640,137+j*8,214,1048,9,21,NAVY if j else WHITE,4)
        for side in [-1,1]:
            for j in range(7):
                a.ball(640+side*563,162+51*j,137,22,22,13,WHITE if j%2 else SUN)
            for i in range(7):
                a.ball(640+side*(165+45*i),107,145,16,16,8,SUN if i%2 else WHITE)
            gold_star(a,640+side*510,112,155,24)
        a.box(186,413,204,145,192,34,'52528a',25)
        a.box(186,419,222,129,180,12,'343363',17)
        a.box(186,329,239,144,32,29,GOLD,13)
        for i in [-1,0,1]:
            a.rod((186+i*34-11,324,258),(186+i*34,334,258),7,WHITE)
            a.rod((186+i*34+11,324,258),(186+i*34,334,258),7,WHITE)
        a.box(186,504,246,145,19,18,GOLD,8)
        # Console and toggle plinths.
        a.box(640,619,210,1174,171,176,'dc3862',50)
        a.box(640,601,281,1172,160,120,'ff8191',46)
        a.box(640,603,320,1134,148,72,'ffc65a',33)
        a.box(640,598,350,1122,142,40,'fff3c7',20)
        for x in [216,1064]:
            a.drum(x,630,375,188,31,108,'d58242',9,rx=-90)
            a.drum(x,621,395,181,23,107,GOLD,10,rx=-90)
            a.drum(x,615,410,159,18,97,'7b4254' if x>640 else NAVY,8,rx=-90)
        for x in [98,1182]:
            for y in [563,635]:a.ball(x,y,373,13,13,10,'f3b14c')
    a.save('scene-claw',radius=36)
    a=Scene(176,112)
    a.drum(88,60,0,145,55,90,'b91c41',19,rx=-44)
    a.drum(88,49,18,145,35,91,'fa2943',16,rx=-43)
    a.ball(51,22,50,29,9,5,'ff9390',rz=-17)
    a.save('crane-button')
    a=Scene(96,96)
    a.ball(48,48,0,93,93,93,'158fdc')
    a.ball(29,23,35,24,12,6,'cefcff',rz=-31)
    a.save('crane-stick')
    a=Scene(120,84)
    a.drum(60,45,0,74,73,70,NAVY,21)
    a.drum(60,40,0,101,52,92,'1ac4bc',19)
    a.drum(60,34,0,106,16,97,'ffcf46',7)
    a.ball(60,42,44,50,47,17,WHITE)
    gold_star(a,60,42,54,18)
    a.save('crane-head')

def barn(a):
    a.box(0,-58,0,193,119,151,'ce3438')
    a.box(0,-134,70,105,68,13,RED,3,t=.91)
    for i in range(-5,6):a.box(17*i,-64,76,15,116,5,'ed5141')
    for i in [-1,1]:
        a.box(i*51,-149,0,132,18,192,'315b76',7,rz=32*i)
        a.box(i*51,-149,95,132,10,10,WHITE,4,rz=32*i)
        a.box(i*92,-60,80,11,124,10,WHITE)
        a.box(i*46,-45,86,9,91,14,WHITE)
        a.rod((i*40,-82,86),(-i*40,-6,86),8,WHITE)
    a.box(0,-45,78,82,88,10,'af2d30')
    a.box(0,-89,86,123,10,13,WHITE)
    a.box(0,-119,77,41,39,8,WHITE)
    a.box(0,-119,83,31,29,7,NAVY)
    for i in [0,90]:a.box(0,-119,87,35,4,5,MILK,rz=i)
    for j in [-1,0,1]:
        a.box(-96,-67,42*j,9,36,34,MILK)
        a.box(-101,-67,42*j,6,27,26,TEAL)

def pasture():
    a=canvas()
    sky(a,sun=(410,55))
    rand=random.Random(148)
    # Rolling hedges, rows of corn and a timber fence.
    with a.at(640,154,0,rx=-23):
        a.box(0,42,920,2290,84,1900,'a9df67')
        for i in range(-14,15):
            a.ball(i*71,-12,0,164,87+14*(i%3),92,['6cc773','69c974','86cb4c'][i%3])
            if abs(i)>8 or i in [2,7]:
                with a.at(i*71,0,93,s=.65+i%4*.098):tree(a,'70b84c') if i%2 else pine(a)
        for i in range(-11,12):
            x=i*82
            for y in [-17,-44]:a.box(x,y,215,94,13,12,'ffdfa4')
            a.box(x+41,-28,223,16,69,19,MILK)
            a.ball(x+41,-44,234,6,6,4,OAK)
            if -3<=i<=2:
                for j in range(3):
                    with a.at(x-23+23*j,0,176):
                        a.rod((0,0,0),(0,-72,0),6,GREEN)
                        a.ball(0,-78,0,17,31,16,SUN)
                        for side in [-1,1]:a.ball(12*side,-42+side*6,0,16,47,11,LEAF,rz=side*44)
        with a.at(-424,0,133,ry=17,s=.89):barn(a)
        a.drum(-546,-53,74,73,123,73,'c4e7e3',5)
        for j in range(4):a.drum(-546,-15-30*j,74,76,5,76,WHITE)
        a.ball(-546,-111,74,77,55,77,RED)
        for x in [-330,332,542]:
            for k in range(3):
                dx=x+(k-1)*34
                h=-17 if k!=1 else -48
                a.box(dx,h,154,65,37,62,'efb435',8)
                for i in [-1,1]:a.box(dx+16*i,h,155,5,39,64,'ffdf88')
        for i in range(145):
            x=rand.randint(-900,900); z=rand.randint(246,1180)
            if i%5==0:
                with a.at(x,0,z,s=.46):flower(a,rand.choice([WHITE,SUN,PINK]))
            else:
                for j in [-1,1]:a.ball(x+5*j,-2,z,8,16,9,'82c74a',rz=j*40)
        for side in [-1,1]:
            for j in range(5):
                with a.at(side*(636+j%2*31),0,355+j*200,s=.75):tree(a) if j%2 else pine(a)
        for x,z,w,c,d in [(-206,447,270,'ddab6d','bb8256'),(-394,900,353,'ffe29d','43cadd')]:
            a.drum(x,-2,z,w,9,250,c,3)
            a.drum(x,-7,z,w-25,8,221,d,3)
        for i in range(8):
            x=-394+144*cos(i*1.3)
            z=900+94*sin(i*1.3)
            a.drum(x,-16,z,39,8,35,'59be63')
            if i%2==0:
                with a.at(x,-19,z,s=.53):flower(a,PINK)
        for x in [-540,-239]:
            for j in range(3):
                a.rod((x+j*9,0,874),(x+j*10,-46,874),4,GREEN)
                a.ball(x+j*10,-48-7*(j%2),874,9,26,9,COCOA)
        # White windmill, turning blades are a separate game object.
        a.drum(353,-52,106,102,130,94,WHITE,10,t=.21)
        a.drum(353,-130,106,75,62,75,'ee6c45',10,t=.83)
        a.box(353,-28,151,29,53,13,TEAL,5)
        a.box(353,-63,149,68,8,28,TAN)
        for j in [-1,1]:a.box(353+j*21,-65,156,17,21,8,SKY)
    with a.at(640,630,2400):
        a.box(0,8,0,1210,158,89,'a85a38',39)
        a.box(0,0,35,1204,154,63,'e69353',28)
        for j in [-1,0,1]:a.box(0,j*45,62,1183,45,17,'ffcf89' if j else 'ffc87d')
        for x in [-577,577]:
            for y in [-45,45]:a.ball(x,y,72,10,10,9,OAK)
    a.save('scene-farm',radius=37)
    a=Scene(178,178)
    for i in range(4):
        with a.at(89,89,0,rz=i*90):
            a.rod((0,0,0),(0,-82,0),6,OAK)
            a.box(6,-53,4,22,61,8,WHITE,4)
            for j in range(4):a.box(6,-76+15*j,9,22,3,4,TAN,1)
    a.ball(89,89,7,32,32,21,RED)
    a.ball(89,89,16,16,16,9,GOLD)
    a.save('farm-sails')

if __name__=='__main__':
    cabinet()
    pasture()
