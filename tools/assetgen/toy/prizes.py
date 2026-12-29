"""Original pocket-sized career figures and one continuous puffed heart."""
from studio import *
from fruit import surface

JOBS = 'police firefighter doctor nurse teacher chef farmer astronaut painter pilot'.split()

def heart():
    # Single rounded silhouette, shallow cleft and a soft tip. Sweep the front
    # and back together so the lobes don't form a dark crease down the middle.
    a=Scene(108,96)
    a.scale=3
    u=np.linspace(0,1,36,endpoint=False)[:,None]
    def arc(p,q,r,s):
        return (1-u)**3*p+3*u*(1-u)**2*q+3*u**2*(1-u)*r+u**3*s
    side=np.concatenate([arc(np.array([0,6.2]),[1.6,6.2],[2.6,1],[8,1]),
        arc(np.array([8,1]),[14,1],[17,5],[17,10]),
        arc(np.array([17,10]),[17,18],[6,27],[2,30]),
        arc(np.array([2,30]),[1,30.8],[.5,31],[0,31]),[[0,31]]])
    line=np.concatenate([side[::-1],side[1:]*[-1,1]])[::-1]
    t=np.linspace(-pi/2+.001,pi/2-.001,61)[:,None]
    x,y=line.T
    # Round the inner rings into ovals. Only the outer lip has a notch.
    blend=np.cos(t)**2
    radius=np.hypot(x/17,(y-14)/14)
    factor=np.cos(t)*(blend+(1-blend)/radius)
    surface(a,np.stack([18+x*factor,14+(y-14)*factor,
        np.broadcast_to(8*np.sin(t),(len(t),len(x)))],axis=-1),'f33e62')
    a.ball(8,6,6.4,5,2.7,1.6,'ffccd5',rz=-36)
    a.save('heart',3,12)

def cross(a,x,y,z,c):
    for i in [0,90]:a.box(x,y,z,29,9,5,c,2,rz=i)

def career(a,k):
    shirt,pants,hair,skin=[
        (BLUE,NAVY,'352a3a','d89660'),(RED,NAVY,COCOA,'ffcc95'),
        (WHITE,TEAL,'42303f','f1ad7b'),('32c8b7',TEAL,COCOA,'ffe0b5'),
        (PURPLE,'53345a',COCOA,'ffbe97'),(WHITE,'982b41',OAK,'da9761'),
        (SUN,BLUE,'4c3630','c17e51'),(WHITE,'a4bddd',INK,'f7b688'),
        (ROSE,TEAL,'652c28','ffdaaf'),(NAVY,NAVY,'362c32','e8a775')
    ][JOBS.index(k)]
    b=a.ball
    for i in [-1,1]:
        b(i*21,85,0,34,48,44,pants)
        b(i*22,103,7,42,25,52,WHITE if k in ('doctor','nurse','astronaut') else NAVY)
        a.rod((32*i,39,2),(51*i,67,20),31,shirt)
        b(53*i,70,24,28,28,30,skin)
        if k=='firefighter':a.drum(48*i,56,15,35,10,36,SUN,2)
    a.box(0,53,0,88,74,66,shirt,28)
    if k in ('firefighter','police','pilot'):
        a.box(0,68,0,92,13,70,SUN if k=='firefighter' else INK,6)
        a.box(0,68,37,17,11,5,GOLD)
        a.box(0,43,35,10,28,5,NAVY if k!='pilot' else GOLD)
        star(a,22,46,36,10)
    if k=='doctor':
        a.path([(-23,26,40),(-20,58,40),(0,69,41),(18,53,40),(21,22,40)],6,NAVY)
        b(21,52,45,26,26,9,TEAL)
        b(21,52,50,14,14,4,WHITE)
    if k=='teacher':
        with a.at(0,56,43):
            for i in [-1,1]:
                a.box(19*i,0,0,40,46,10,RED,3,rz=-9*i)
                a.box(18*i,-4,6,34,39,6,MILK,3,rz=-9*i)
                for j in [-10,0,10]:a.box(18*i,j,10,21,3,3,OAK,1,rz=-9*i)
    if k=='farmer':
        a.box(0,65,31,70,33,14,BLUE)
        for i in [-1,1]:
            a.box(22*i,40,33,13,32,10,BLUE)
            b(22*i,52,39,9,9,5,GOLD)
    if k=='chef':
        for i in [-1,1]:
            b(i*11,35,37,28,18,9,RED,rz=i*23)
            for j in [53,69]:b(i*13,j,34,9,9,6,COCOA)
    if k=='astronaut':
        a.box(0,57,35,56,35,14,'7491b5')
        for i,c in enumerate((RED,SUN,MINT)):b(i*14-14,56,43,11,11,7,c)
    # Give each silhouette an oversized tool, readable even on a phone.
    with a.at(-66,48,43,rz=15):
        if k=='police':
            a.rod((0,0,0),(0,37,0),11,NAVY)
            b(0,-10,0,57,57,12,WHITE)
            b(0,-10,6,44,44,7,RED)
            a.box(0,-10,10,31,10,5,WHITE)
        if k=='firefighter':
            a.box(0,11,0,42,62,36,'e31c30',16)
            a.box(0,-23,0,12,15,10,NAVY)
            a.path([(-3,-26,0),(-24,-26,0),(-32,-11,0),(-32,14,0)],8,INK)
            a.box(0,9,18,32,17,4,WHITE)
            a.ball(11,-27,0,29,10,12,NAVY)
        if k in ('doctor','nurse'):
            a.box(0,-8,0,27,26,10,NAVY)
            a.box(0,13,0,60,48,24,TEAL if k=='doctor' else WHITE,10)
            cross(a,0,12,14,WHITE if k=='doctor' else ROSE)
        if k=='teacher':
            a.rod((0,-40,0),(0,34,0),12,GOLD)
            a.drum(0,-50,0,12,17,12,CREAM,1,t=.8)
            b(0,-59,0,6,7,6,INK)
        if k=='chef':
            a.rod((0,0,0),(0,32,0),12,OAK)
            b(0,-5,0,60,60,17,NAVY)
            b(0,-6,8,43,40,9,WHITE)
            b(0,-6,14,20,20,9,GOLD)
        if k=='farmer':
            a.drum(0,9,0,30,66,28,ORANGE,9,t=-.78)
            for i in [-1,0,1]:b(i*10,-33,0,17,35,15,GREEN,rz=i*35)
        if k=='painter':
            a.rod((0,-24,0),(0,35,0),13,TAN)
            a.box(0,-20,0,28,20,15,NAVY)
            a.box(0,-40,0,32,26,15,BLUE)
            b(112,0,6,64,54,13,TAN)
            for i,c in enumerate([RED,SUN,MINT,BLUE]):b(112+20*cos(i*1.4),15*sin(i*1.4),13,14,14,7,c)
        if k in ('astronaut','pilot'):
            a.box(0,5,0,66,15,14,ORANGE if k=='astronaut' else BLUE,7)
            b(0,0,7,24,72,24,WHITE)
            b(0,-7,18,14,14,7,BLUE)
            b(0,29,8,37,13,16,RED)
    with a.at(0,-22,0):
        if k=='astronaut':
            b(0,-7,-6,182,167,145,WHITE)
            b(0,-5,32,156,145,100,NAVY)
            for i in [-1,1]:a.box(87*i,0,0,24,63,60,ORANGE,12)
        if k in ('nurse','teacher','painter'):
            a.box(0,4,-26,149,132,87,hair,42)
            for i in [-1,1]:b(i*66,24,1,32,66,44,hair)
        with a.at(z=45 if k=='astronaut' else 0,s=.86 if k=='astronaut' else 1):
            a.box(0,0,0,139,119,116,skin,53)
            b(0,-29,-15,146,85,123,hair)
            for i in [-1,1]:
                b(68*i,9,1,19,31,24,skin)
                b(28*i,-37,38,81,41,32,hair,rz=i*18)
            face(a,0,7,57,48,14)
            if k=='teacher':
                for i in [-1,1]:
                    a.path([(25*i+21*cos(j*pi/10),6+20*sin(j*pi/10),65) for j in range(21)],4,INK)
                a.rod((-6,6,65),(6,6,65),5,INK)
        if k in ('police','pilot'):
            a.drum(0,-51,0,162,48,148,BLUE if k=='police' else NAVY,13,t=-.18)
            a.drum(0,-37,0,155,10,147,GOLD,4)
            a.drum(0,-30,26,149,12,134,INK,6)
            if k=='police':star(a,0,-55,74,20)
            else:
                for i in [-1,1]:a.box(19*i,-52,74,41,11,8,GOLD,rz=-10*i)
                b(0,-52,79,21,21,9,SUN)
        if k=='firefighter':
            b(0,-40,0,159,91,148,'ee2738')
            a.drum(0,-32,1,189,16,164,RED)
            a.box(0,-64,0,20,57,153,RED,10)
            a.box(0,-53,79,42,44,13,GOLD,13)
            b(0,-53,86,17,26,9,RED,t=.5)
        if k=='doctor':
            a.drum(0,-34,0,153,21,134,WHITE)
            b(18,-44,69,52,52,18,NAVY)
            b(18,-44,79,40,40,9,'b8eaff')
            b(18,-44,85,14,14,6,TEAL)
        if k=='nurse':
            a.box(0,-59,16,121,52,99,WHITE,12,t=-.18)
            cross(a,0,-58,68,ROSE)
        if k=='chef':
            a.drum(0,-49,0,140,36,133,WHITE)
            for i in [-1,0,1]:b(i*44,-67-6*(i==0),10,76,55,115,WHITE)
        if k=='farmer':
            a.drum(0,-56,0,128,57,120,GOLD,19)
            a.drum(0,-43,0,130,18,124,RED)
            a.drum(0,-32,0,207,16,175,SUN,7)
        if k=='painter':
            b(0,-53,0,166,64,143,RED,rz=11)
            b(13,-83,0,19,22,19,RED)

def render():
    heart()
    for k in JOBS:
        a=Scene(288,288)
        with a.at(153,145,0,rx=-5,ry=-5,s=1.12):career(a,k)
        a.save('prize-'+k,3,17)

if __name__=='__main__':render()
