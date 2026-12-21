from studio import *
from friends import person

def wheel(a,x,y,z,d,c):
    for i,(f,col) in enumerate([(1,NAVY),(.72,WHITE),(.6,c),(.26,SUN)]):
        a.drum(x,y,z+i*d*.063,d*f,d*.28,d*f,col,d*.06,rx=90)

def engine(a):
    # Side elevation in the same 512 x 384 coordinate system as the railway.
    a.box(245,287,0,459,61,134,NAVY,22)
    a.box(247,271,0,469,31,152,RED,15)
    a.box(119,170,0,164,202,139,RED,24)
    a.box(115,157,66,111,113,26,CREAM,14)
    a.box(115,157,79,95,97,17,TEAL,8)
    a.box(115,158,85,86,85,16,SKY,8)
    a.box(115,159,92,12,99,12,WHITE,5)
    a.box(117,224,75,133,13,15,GOLD)
    a.box(118,69,0,210,48,169,TEAL,23)
    a.box(117,83,0,213,14,171,SUN)
    a.drum(319,206,3,138,258,144,TEAL,27,rz=90)
    for x in (227,370,430):
        a.drum(x,207,0,144,22,153,GOLD,8,rz=90)
    a.drum(451,207,0,147,40,151,RED,15,rz=90)
    a.ball(473,188,0,43,54,70,SUN)
    a.drum(410,101,0,62,108,61,NAVY,9,t=-.21)
    a.drum(410,54,0,107,42,98,RED,17)
    a.drum(410,42,0,108,16,100,GOLD,7)
    a.drum(287,123,0,59,76,62,GOLD,26)
    a.drum(287,133,0,76,15,78,ORANGE,6)
    a.drum(301,209,76,99,24,99,GOLD,9,rx=90)
    a.drum(301,209,91,78,20,78,RED,9,rx=90)
    star(a,301,209,102,28)
    for x,y,d in ((110,318,115),(237,318,115),(348,337,78),(433,337,78)):
        wheel(a,x,y,86,d,RED)
    a.rod((101,336,130),(247,336,130),15,GOLD)
    for x in (110,237):a.ball(x,336,136,19,19,14,WHITE)

def carriage(a,c):
    a.box(256,211,0,448,24,74,NAVY,10)
    a.box(256,126,0,397,176,150,c,32)
    a.box(256,198,0,405,16,155,GOLD,8)
    a.box(256,32,0,414,47,170,TEAL,22)
    a.box(256,49,0,413,14,169,SUN,7)
    for x in (136,256,376):
        a.box(x,121,67,114,122,47,WHITE,21)
        a.box(x,121,85,97,104,27,NAVY,13)
        a.box(x,121,93,92,98,23,SKY,11)
        a.box(x,175,90,111,12,29,GOLD)
    for x in (118,190,322,394):wheel(a,x,225,87,62,RED)

def vehicle(a,k):
    c={'ambulance':WHITE,'bus':GOLD,'taxi':SUN,'fire':RED,'police':BLUE,'truck':TEAL,'car':RED}[k]
    if k=='car':
        a.drum(0,43,0,220,55,152,NAVY,19)
        a.drum(0,30,0,218,16,151,SUN,6)
        a.box(0,14,0,191,66,128,RED,33)
        a.box(-4,-3,0,142,28,89,NAVY,14)
        with a.at(-7,-105,0,ry=37,s=.57):person(a,'terri')
        a.box(52,-4,0,81,41,126,RED,21)
        for i in (-1,1):a.ball(86,-5,40*i,22,20,26,WHITE)
        return
    a.box(0,24,0,207,72,111,c,24)
    a.box(0,49,0,218,19,117,NAVY,9)
    x=50 if k=='truck' else -6
    length=89 if k=='truck' else 194 if k in ('bus','fire','ambulance') else 151
    a.box(x,-24,0,length,89,101,c,24)
    a.box(x,-24,0,length+1,45,105,NAVY,16)
    for i in (-1,1):
        for j in range(-1,2):
            if length<100 and j!=0:continue
            a.box(x+j*length*.31,-24,i*52,length*.26,34,8,SKY,4)
        a.ball(99,17,i*33,14,21,25,WHITE)
    a.box(x+length*.5,-24,0,7,33,80,SKY,3)
    if k=='truck':a.box(-50,-28,0,108,112,112,ORANGE,15)
    if k=='taxi':a.box(0,-73,0,48,22,37,BLACK)
    if k in ('ambulance','police','fire'):
        a.box(24,-78,0,54,24,29,RED)
        a.box(38,-78,0,28,25,31,BLUE)
        a.box(-45,17,56,71,44,7,WHITE,3)
        if k=='ambulance':
            for angle in (0,90):a.box(-45,17,62,39,12,6,RED,3,rz=angle)
        else:star(a,-45,17,62,19)
    if k=='fire':
        for h in (-78,-95):a.box(-45,h,5,148,7,16,CREAM,3)
        for j in range(5):a.box(-100+28*j,-86,5,7,19,12,CREAM,3)
    for x in (-68,68):
        for i in (-1,1):wheel(a,x,56,54*i,54,TEAL)

def transport(a,k):
    if k=='airplane':
        a.ball(0,0,0,231,68,65,WHITE)
        a.ball(-7,5,0,70,19,230,RED,ry=7)
        a.ball(-80,-27,0,47,89,17,TEAL,rz=-24)
        a.ball(76,-13,0,52,38,52,NAVY)
        for i in range(4):a.ball(-52+i*27,-7,30,16,17,10,BLUE)
        for i in (-1,1):a.drum(10,18,i*71,36,61,36,TEAL,12,rz=90)
    if k=='ship':
        a.box(0,36,0,175,83,90,RED,20,t=-.22)
        a.box(0,11,0,203,28,97,TEAL,14)
        a.box(-8,-25,0,144,57,78,WHITE,18)
        for i in range(4):a.ball(-58+i*32,-25,38,20,21,10,BLUE)
        a.drum(-37,-66,0,42,51,36,NAVY,9)
        a.drum(-37,-88,0,45,18,39,GOLD,6)
    if k=='bicycle':
        for i in (-1,1):
            with a.at(65*i,39,0):
                for j in range(20):
                    with a.at(rz=j*18):a.rod((-7,-45,0),(7,-45,0),12,NAVY)
                for j in range(4):
                    with a.at(rz=j*45):a.rod((0,-39,0),(0,39,0),3,SKY)
        a.path([(-65,39,0),(-24,-22,0),(45,-22,0),(0,39,0),(-65,39,0)],11,TEAL)
        a.rod((-34,-51,0),(0,39,0),13,RED)
        a.rod((65,39,0),(38,-68,0),12,TEAL)
        a.rod((19,-64,0),(52,-64,0),14,RED)
        a.box(-36,-54,0,50,18,32,NAVY)
        a.ball(0,39,5,27,27,19,SUN)

def render():
    a=Scene(512,384)
    engine(a)
    a.save('train-locomotive')
    for k,c in zip(['yellow','pink','green','blue'],[GOLD,ROSE,MINT,BLUE]):
        a=Scene(512,278)
        carriage(a,c)
        a.save('train-car-'+k)
    for k in ('train-badge','vehicle-train'):
        a=Scene()
        with a.at(128,128,0,rx=-11,ry=-18,s=.47):
            with a.at(-256,-192,0):engine(a)
        a.save(k)
    for k in ('taxi','truck','police','ambulance','bus','fire','car'):
        a=Scene()
        with a.at(128,149 if k=='car' else 128,0,rx=-19,ry=-30,s=.93):
            vehicle(a,k)
        a.save('car-red' if k=='car' else 'vehicle-'+k)
        if k=='car':a.save('automobile')
    for k in ('ship','airplane','bicycle'):
        a=Scene()
        with a.at(128,128,0,rx=-34 if k=='airplane' else -11,ry=-20 if k!='bicycle' else -8,rz=-12 if k=='airplane' else 0):
            transport(a,k)
        a.save('vehicle-'+k)
