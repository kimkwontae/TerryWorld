from studio import *

BARS=[RED,ORANGE,GOLD,GREEN,TEAL,BLUE,PURPLE,ROSE]
TOOLS=['bandage','icepack','water','comb','toothbrush','tissue']

def ring(a,r,w,c):
    for j in range(32):
        with a.at(rz=j*11.25):a.rod((-r*.1,-r,0),(r*.1,-r,0),w,c)

def pot(a,lid):
    a.drum(0,22,0,176,119,160,RED,34)
    for i in (-1,1):a.box(i*95,0,0,50,28,63,NAVY,12)
    a.drum(0,-31,0,181,17,166,ORANGE,7)
    if lid:
        a.ball(0,-45,0,186,68,166,GOLD)
        a.drum(0,-37,0,191,17,172,ORANGE,8)
        a.drum(0,-88,0,43,36,42,NAVY,12)
    else:
        a.drum(0,-37,0,162,15,146,MILK,7)
        a.drum(0,-41,0,143,13,125,GOLD,6)
    face(a,0,16,79,52,13)

def icon(a,k):
    if k=='cooking':pot(a,True)
    if k=='hospital':
        a.box(0,-65,0,98,64,32,TEAL,16)
        a.box(0,18,0,210,155,94,'eefffb',27)
        a.box(0,-43,0,211,38,95,MINT,18)
        a.drum(0,23,48,106,15,106,TEAL,7,rx=90)
        for i in (0,90):a.box(0,23,59,76,25,18,WHITE,7,rz=i)
    if k=='blocks':
        for i,c in enumerate((ROSE,BLUE,SUN)):
            a.box(0,63-64*i,0,190-43*i,60,94,c,13,ry=8*i)
        star(a,-17,-66,51,24)
    if k=='music':
        a.box(0,0,-20,209,95,30,OAK,14)
        for i,c in enumerate([RED,GOLD,GREEN,BLUE,PURPLE]):
            a.box((i-2)*43,0,0,40,171-19*i,29,c,13)
            for j in (-1,1):a.ball((i-2)*43,j*(65-9*i),17,12,12,8,MILK)
        a.rod((44,-91,48),(-16,82,48),14,COCOA)
        a.ball(44,-91,48,49,49,49,GOLD)
    if k=='drawing':
        a.drum(-16,0,0,187,42,192,CREAM,20,rx=90)
        for i,c in enumerate((PURPLE,BLUE,GREEN,GOLD,RED)):
            with a.at(-16,0,18,rz=(i-1)*48):
                a.ball(0,-63,4,41,41,21,c)
        for j,c in enumerate((TEAL,RED)):
            with a.at(36+j*39,4,48,rz=21):
                a.drum(0,5,0,25,156,25,c,6)
                a.drum(0,-84,0,15,32,15,TAN,2,t=.7)
                a.ball(0,-101,0,9,15,9,c)

def tool(a,k):
    if k=='bandage':
        a.box(0,0,0,217,89,34,'ffb56c',17)
        a.box(0,0,18,80,68,10,MILK)
        for i in (-1,1):
            for y in (-20,0,20):
                for x in (61,83):a.ball(x*i,y,17,9,9,5,OAK)
    if k=='icepack':
        a.ball(0,20,0,186,146,152,BLUE)
        for j in range(6):
            with a.at(ry=j*60):a.ball(0,21,48,92,129,87,'61c6ed',t=.31)
        a.drum(0,-61,0,90,29,87,WHITE,12)
        a.drum(0,-82,0,78,24,76,TEAL,8)
        for i in range(3):a.box(0,24,93,12,65,7,WHITE,3,rz=i*60)
    if k=='water':
        a.drum(0,4,0,140,180,140,SKY,13,t=-.14)
        a.drum(0,-53,0,163,63,163,'d1fcff',10)
        a.drum(0,-85,0,139,6,139,BLUE,3)
        face(a,0,6,69)
    if k=='comb':
        a.box(0,-42,0,219,45,26,PURPLE,13)
        for i in range(-5,6):a.box(i*20,10,0,11,107,19,LILAC,5)
    if k=='toothbrush':
        a.box(0,5,0,26,210,27,TEAL,12)
        a.box(0,50,0,38,109,39,MINT,15)
        for i in range(5):a.box(26,-91+i*12,0,47,11,31,WHITE if i%2 else SKY,5)
    if k=='tissue':
        a.box(0,41,0,188,102,115,ROSE,21)
        a.box(0,-2,0,191,25,116,PINK,12)
        a.box(0,-12,0,109,10,40,RED)
        a.box(-9,-48,0,84,87,18,WHITE,8,rz=-9)
        a.box(24,-40,1,58,70,21,'fff4f1',8,rz=14)
        face(a,0,33,58)

def render():
    for k in ('blocks','hospital','drawing','music','cooking'):
        a=Scene()
        with a.at(128,129,0,rx=-15,ry=-19,rz=-6 if k!='blocks' else 0,s=.92):icon(a,k)
        a.save('icon-'+k)
    for k in TOOLS:
        a=Scene()
        with a.at(128,128,0,rx=-15,ry=-12,rz=-32 if k in ('comb','bandage') else 14 if k=='toothbrush' else 0,s=.94):tool(a,k)
        a.save('tool-'+k)
    a=Scene(300,206)
    with a.at(150,72,0,rx=-14,s=1.18):pot(a,False)
    a.save('pot')
    a=Scene()
    with a.at(128,145,0,rx=-19):
        a.drum(0,10,0,192,120,188,RED,17)
        for y in (66,-46):a.drum(0,y,0,205,22,196,GOLD,10)
        a.drum(0,-54,0,192,17,185,MILK,7)
        for i in (-1,1):
            a.rod((23*i,-67,0),(86*i,-122,0),12,OAK)
            a.ball(23*i,-67,0,28,28,28,ORANGE)
        for j in range(10):
            with a.at(ry=j*36):
                a.rod((-20,-40,94),(20,60,94),7,WHITE)
    a.save('music-drum')
    a=Scene()
    with a.at(128,100,0,ry=-14):
        ring(a,84,27,GOLD)
        a.box(0,116,0,47,60,35,RED,16)
        for i in range(8):
            with a.at(rz=i*45):a.drum(0,-84,9,34,18,34,WHITE,6,rx=77)
    a.save('music-bells')
    for i,c in enumerate(BARS):
        h=206-14*i
        a=Scene(72,h)
        a.box(36,h/2,0,72,h,40,c,18)
        a.ball(36,25,19,15,15,9,MILK)
        a.save('bar-'+str(i),3)
    for k,w,h,c,t in [('wide',112,50,RED,0),('square',74,74,BLUE,0),('triangle',92,74,GOLD,.99),
                       ('circle',68,68,GREEN,0),('roof',100,60,PURPLE,.316),('tall',62,98,ROSE,0)]:
        a=Scene(w,h)
        a.box(w/2,h/2,0,w/(1+t),h,39,c,100 if k=='circle' else 5 if t else 13,t=t)
        a.save('stack-block-'+k,3,10)
    a=Scene(36,36)
    star(a,18,19,0,15,GOLD)
    a.save('star',4,5)
    a=Scene(36,32)
    for i in (-1,1):a.ball(18+i*5,15,0,19,29,18,RED,rz=i*37)
    a.save('heart',4,5)
    a=Scene(64,42)
    a.box(32,18,0,62,29,32,TEAL,12)
    a.ball(32,31,4,20,20,19,NAVY)
    a.ball(32,17,15,15,15,8,SUN)
    a.save('claw-head',3)
    a=Scene(12,38)
    a.box(6,19,0,12,38,12,'9ab3c8',6)
    a.save('claw-arm',3)
    for key,w in [('spark',16),('smoke',32)]:
        a=Scene(w,w)
        a.ball(w/2,w/2,0,w-2,w-2,w-2,WHITE)
        a.save(key,3,6)
