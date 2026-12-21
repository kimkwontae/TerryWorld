"""Isometric rooms and front-facing play surfaces in the 1280 x 720 safe area."""
from outdoors import canvas,tiles
from studio import *

# Wall, trim, patterned floor and rug
PALETTES={
    'opening':('ffdbac',ROSE,'ffdfa7','ffc9be'),
    'hospital':('c3eee0',TEAL,'b8eddf','8edecb'),
    'blocks':('ffdfaa',SKY,'ffdfab','9ed9ed'),
    'drawing':('bce5ff',LILAC,'ffcf93',PINK),
    'cooking':('ffe4b7','49c2b8','f6c78a','ffac77'),
    'claw':('e9d3ff',ROSE,'dbcbfc','ffb7c9'),
    'aquarium':('bbebfb',SKY,'a0def1','81cddd'),
    'music':('ccc0f4',RED,'ffc58c','ffa384'),
}

def window(a,trim):
    a.box(0,-294,15,287,258,33,WHITE,16)
    a.box(0,-294,33,251,220,18,'93dfff',9)
    for x,y in [(-65,-295),(66,-348)]:
        a.ball(x,y,43,96,30,6,WHITE)
        a.ball(x,y-11,43,53,44,8,WHITE)
    a.box(0,-294,46,14,224,11,WHITE)
    a.box(0,-294,46,252,13,11,WHITE)
    a.box(0,-413,58,340,17,19,TAN)
    a.box(0,-160,32,318,20,96,WHITE)
    for side in [-1,1]:
        for i in range(3):
            a.box(side*(148-17*i),-286,70,29,273,24,trim,11,rz=side*3)
        a.box(side*136,-224,75,75,20,28,SUN)

def cabinet(a,k,trim):
    a.box(0,-77,77,345,154,142,WHITE,16)
    a.box(0,-155,78,365,23,161,TAN,10)
    for x in [-112,0,112]:
        a.box(x,-79,150,105,121,21,trim,10)
        a.ball(x,-112,167,18,18,19,WHITE)
    for i,c in enumerate([PINK,MINT,SUN]):
        with a.at(i*55-110,-165,69):
            h=57+(i%2)*35
            a.drum(0,-h/2,0,47,h,47,WHITE,9)
            a.drum(0,-h,0,48,14,48,c)
            a.ball(0,-h/2,24,27,27,4,c)
    a.drum(97,-194,90,63,62,63,ROSE,6,t=-.12)
    for i in range(-2,3):
        a.ball(97+i*15,-239,90+i%2*10,28,84,28,GREEN if i%2 else LEAF,rz=i*28)
    if k=='hospital':
        a.box(0,-328,25,138,132,35,WHITE,17)
        for j in range(2):a.box(0,-328,48,83,29,15,ROSE,7,rz=90*j)
    else:
        a.box(0,-287,41,330,18,92,TAN)
        for i,c in enumerate([GOLD,ROSE,TEAL,BLUE]):
            if k=='cooking':
                a.drum(-100+i*62,-334,40,53,76,53,MILK,10)
                a.drum(-100+i*62,-375,40,53,15,53,c)
            else:
                a.box(-90+i*47,-341,43,39,90,64,c)
                a.box(-90+i*47,-317,76,39,13,3,WHITE)

def play_wall(a,k,side,trim):
    if k=='aquarium':
        for i in range(7):
            x=side*(90+155*i)
            a.drum(x,-262,18,124,23,124,WHITE,9,rx=90)
            a.drum(x,-262,31,95,11,95,TEAL,4,rx=90)
            a.drum(x,-262,37,83,9,83,SKY,4,rx=90)
            a.ball(x-17,-274,45,17,31,8,WHITE,rz=32)
            a.box(x,-42,19,162,29,36,TEAL,10)
        return
    if k=='claw':
        for i in range(10):
            x=side*(67+134*i)
            a.box(x,-320,0,134,660,14,'ffe4ea' if i%2 else 'fbc6db',6)
            a.box(x,-475,41,134,322,142,ROSE if i%2 else MILK,60)
            a.ball(x,-322,64,34,34,34,SUN)
        return
    if k in ('blocks','hospital','drawing'):
        with a.at(side*950,0,0):cabinet(a,k,trim)
        if k=='drawing':
            for i,c in enumerate([RED,GOLD,GREEN,BLUE,LILAC,ROSE]*2):
                x=side*(50+100*i)
                h=297+sin(i*1.6)*47
                a.drum(x,-h/2,20,93,h,93,c,8)
                a.drum(x,-h-35,20,57,78,57,CREAM,5,t=.69)
                a.drum(x,-h-80,20,19,25,19,c,4,t=.7)
            return
        with a.at(side*627,0,0):window(a,trim)
        if k=='blocks':
            for i,c in enumerate([ROSE,GOLD,BLUE]):
                a.box(side*(230+79*i),-87,17,68,68,27,c,12)
                star(a,side*(230+79*i),-87,34,17,WHITE)
        else:
            with a.at(side*364,0,0):
                a.box(0,-208,18,156,144,32,WHITE,16)
                for j in range(2):a.box(0,-208,42,91,31,19,ROSE,8,rz=90*j)
        return
    with a.at(side*687,0,0):window(a,trim)
    with a.at(side*355,0,0):cabinet(a,k,trim)
    with a.at(side*1020,0,0):
        if k=='cooking':
            a.box(0,-224,113,322,449,217,SKY,40)
            for y,h in [(-141,264),(-356,153)]:
                a.box(0,y,230,312,h,65,'a9eafa',30)
                a.box(102,y,266,24,87,24,WHITE,11)
            star(a,-52,-173,263,28)
        else:tree_in_pot(a)

def tree_in_pot(a):
    a.drum(0,-78,138,149,156,149,ROSE,15,t=-.15)
    for i in range(-2,3):
        a.ball(43*i,-221,138+i%2*51,104,266,90,GREEN if i%2 else LEAF,rz=24*i)

def room(a,k):
    wall,trim,floor,rug=PALETTES[k]
    with a.at(640,217,0,rx=-30):
        with a.at(z=540):
            tiles(a,[floor,'fff1ce' if k not in ('aquarium','hospital','claw') else 'e3ffff'])
        for side in [-1,1]:
            with a.at(ry=-45*side):
                a.box(side*800,-560,-21,1640,1140,42,wall)
                a.box(side*800,-20,0,1620,50,36,WHITE)
                if k=='music':
                    for n in range(8):
                        a.box(side*(653+n*50),-443,50,73,920,85,ROSE if n%2 else RED,34)
                    a.box(side*829,-225,85,427,44,86,GOLD,18)
                else:
                    play_wall(a,k,side,trim)
                for i in range(5 if k in ("music","opening") else 0):
                    x=side*(77+i*103)
                    h=322+38*(i%3)
                    a.box(x,-h-260,12,4,520,4,WHITE)
                    star(a,x,-h,21,30 if k=='music' else 21,[SUN,WHITE,trim][i%3])
            if k=='blocks':
                for i,c in enumerate([BLUE,ROSE,GOLD]):
                    a.box(509*side,-48-91*i,573,100,94,100,c,13,ry=27+17*i)
        a.drum(0,-5,685,1320,14,828,rug,7)
        a.drum(0,-12,685,1250,7,764,'fff1ce',3)
        a.drum(0,-16,685,1220,7,734,rug,3)

def surface(a,k):
    with a.at(640,0,2100):
        if k=='hospital':
            a.box(0,461,0,492,98,132,WHITE,18,rx=-10)
            for x in [-142,142]:a.box(x,478,75,91,14,15,TEAL)
            for j in range(2):a.box(0,477,77,42,16,15,ROSE,rz=90*j)
            a.box(0,411,61,568,67,233,MINT,32,rx=-13)
        if k=='blocks':
            for x in [-142,142]:a.box(x,605,0,41,88,50,OAK,14)
            a.box(0,578,0,376,54,91,TAN,16)
            a.box(0,561,43,376,32,45,MILK,15)
        if k=='cooking':
            a.box(45,602,0,1000,137,208,'f49363',30)
            a.box(45,528,64,1080,54,430,CREAM,26,rx=-17)
            a.drum(60,492,120,332,32,240,NAVY,14,rx=-12)
            a.drum(60,478,123,294,18,211,'697991',8,rx=-12)
        if k=='music':
            a.box(0,573,0,875,40,126,OAK,17)
            a.box(0,556,54,894,25,91,TAN,12)
        if k=='claw':
            for side in [-1,1]:
                for j,c in enumerate([TEAL,GOLD,ROSE]):
                    x=side*(535+j*51)
                    y=315-61*(j%2)
                    a.rod((585*side,501,-220),(x,y,-220),4,WHITE)
                    a.ball(x,y,-220,85,109,82,c)
            a.box(0,394,0,995,364,185,RED,52,rx=-8)
            a.box(0,381,85,992,345,114,ROSE,45)
            a.box(0,384,131,923,269,51,WHITE,24)
            a.box(0,384,149,903,251,38,'ade6ff',19)
            a.box(0,493,169,883,29,24,'77cbdc',12)
            a.box(0,529,153,230,28,35,NAVY,14)
            for j in range(15):
                a.ball((j-7)*62,232,139,17,17,17,SUN if j%2 else WHITE)
            for side in [-1,1]:
                for i in range(3):star(a,side*478,323+i*60,140,13)
        if k=='aquarium':
            a.box(0,412,0,1195,537,155,'228bb6',56,rx=-9)
            a.box(0,405,72,1186,532,129,'91ebec',57)
            a.box(0,405,130,1159,509,68,WHITE,34)
            a.box(0,405,150,1142,493,54,'55c6ec',27)
            a.box(0,178,180,1107,23,15,'a4f6ff',7)
            for i in range(11):
                a.ball((i-5)*96,617+sin(i*1.5)*11,179,173,54,39,'ffdb93')
            a.box(0,638,195,1116,29,45,'ffdd98',14)
            for x in [-527,527]:
                for i in range(3):
                    a.box(x+i*15-20,230,182,8,56-i*8,8,'d7ffff',4,rz=23)

def render():
    for k in PALETTES:
        a=canvas()
        room(a,k)
        surface(a,k)
        a.save('scene-'+k,radius=52)
