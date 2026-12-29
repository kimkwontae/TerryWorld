from studio import *

FUR={
 'cow':WHITE,'pig':'ffabb5','sheep':'fff2d9','chicken':WHITE,'rabbit':'fff3ed',
 'duck':SUN,'goat':'efcd99','horse':'c67b45','lion':'ffbd44','tiger':'ff9a39',
 'bear':'b87245','elephant':'98badf','panda':WHITE,'monkey':'b97649',
 'giraffe':'ffd060','penguin':'374464','teddy':'d48b53'
}

def animal(a,k,step=0,wave=0,nod=0,tilt=0,blink=False):
    c=FUR[k]
    dark=BLACK if k in ('cow','panda','penguin') else COCOA
    bird=k in ('penguin','chicken','duck')
    paw=ORANGE if bird else dark if k in ('panda','cow','horse','goat','giraffe') else c
    b=a.ball
    # Stubby feet, belly, waving paws and scarf.
    b(0,175,0,112,109,93,c)
    b(0,183,35,83,79,29,WHITE if bird or k=='panda' else MILK)
    for side in (-1,1):
        stride=step*side
        b(34*side+stride*21,219-abs(stride)*10,15+stride*16,48,34,71,paw,ry=side*14,rz=stride*18)
        b(56*side-stride*14,177-wave*25,11-stride*18,33,67,40,paw if k=='panda' else c,rz=side*(-22-wave*75)+stride*27)
        if k in ('teddy','rabbit','bear','monkey'):
            b(34*side+stride*21,221-abs(stride)*10,48+stride*16,24,18,9,PINK if k=='rabbit' else TAN)
    scarf=RED if k in ('teddy','duck','penguin','cow','horse','bear') else TEAL
    a.drum(0,148,2,114,20,95,scarf,8)
    if k!='teddy':
        b(25,159,43,24,37,14,scarf,rz=-27)
        b(5,155,52,17,17,10,GOLD)
    else:
        for i in (-1,1):b(i*18,157,55,36,29,16,RED,t=.25,rz=i*90)
        b(0,158,64,19,19,12,ROSE)
    with a.at(0,92+abs(nod)*.28,6,rx=5-nod,rz=tilt):
        if k=='lion':
            for i in range(12):
                with a.at(rz=30*i):b(0,-65,-18,68,65,58,'dc6a32')
        for i in (-1,1):
            if k=='rabbit':
                b(i*35,-64,-4,38,106,35,c,rz=i*13)
                b(i*35,-70,10,20,74,13,PINK,rz=i*13)
            elif k=='elephant':
                b(i*73,0,-8,79,112,43,c,rz=i*25)
                b(i*76,1,10,54,76,16,'edabbf',rz=i*25)
            elif k in ('cow','goat','horse','sheep','giraffe'):
                b(i*72,-27,-8,41,67,33,BLACK if k=='cow' else c,rz=i*(26 if k=='horse' else 68))
                b(i*76,-26,6,22,44,10,BLUSH,rz=i*68)
                if k in ('cow','goat','giraffe'):
                    a.drum(i*43,-61,-8,20,38,18,CREAM if k!='giraffe' else TAN,8,rz=i*21,t=.36)
                    if k=='giraffe': b(i*49,-78,-7,22,20,21,COCOA)
            elif not bird:
                ear=dark if k in ('panda','tiger') else c
                b(i*59,-44,0,52,63,38,ear,t=.46 if k=="pig" else 0)
                b(i*59,-44,15,32,33,12,TAN if k!='tiger' else MILK)
        if k=='goat':b(0,51,47,37,55,27,WHITE,t=-.4)
        if k=='chicken':
            for i in range(-1,2):b(i*17,-63,0,27,45-abs(i)*12,26,RED,rz=i*25)
        if k=='duck':b(6,-59,0,30,33,30,c,rz=38)
        a.box(0,0,0,156,132,123,c,58)
        if k=='horse':
            for i in range(3):b(-26+i*19,-55+i*4,27,37,48,33,COCOA,rz=36)
        if k=='sheep':
            for i in range(-2,3):b(i*27,-52+i*i*4,23,53,49,51,WHITE)
        if k in ('monkey','penguin'):
            for i in (-1,1):b(i*23,9,51,76,88,30,CREAM if k=='monkey' else WHITE)
        if k in ('cow','panda'):
            for i in ([-1] if k=='cow' else [-1,1]):
                b(i*33,-5,56,47,49,17,BLACK,rz=i*32)
        if k in ('tiger','giraffe'):
            for i in range(-1,2):b(i*22,-44,48,13 if k=='tiger' else 23,30,14,OAK if k=='giraffe' else BLACK,rz=i*24)
            for i in (-1,1):
                for j in range(2):b(i*64,1+19*j,34,24,9 if k=='tiger' else 18,13,COCOA,ry=i*48)
        for i in (-1,1):
            z=65 if k in ('monkey','penguin','panda') or k=='cow' and i<0 else 59
            if blink:
                a.path([(i*31+j*10,-5+5*j*j,z+5) for j in [-1,-.5,0,.5,1]],5,INK)
            else:
                b(i*31,-2,z,15,20,10,'251a29')
                b(i*31-2,-6,z+4,5,5,3,WHITE)
            b(i*48,14,52,18,10,6,BLUSH,ry=i*27)
        if bird:
            if k=='chicken':b(0,32,58,22,29,15,RED)
            b(0,18,67,56 if k=='duck' else 34,22,34,ORANGE)
            b(0,24,66,42 if k=='duck' else 29,12,33,'e47229')
        elif k=='elephant':
            a.path([(0,16,61),(0,34,73),(-5,47,80),(-20,56,85),(-32,52,90)],25,c)
            b(-32,52,95,16,12,15,NAVY)
        elif k in ('pig','cow','horse','goat'):
            b(0,23,60,77 if k!='pig' else 57,49,39,ROSE if k=='pig' else PINK if k=='cow' else CREAM)
            for i in (-1,1):b(i*13,20,78,8,12,6,'984050' if k=='pig' else COCOA)
        else:
            b(0,20,62,57,40,19,WHITE if k=='rabbit' else MILK)
            b(0,12,74,19,13,12,ROSE if k=='rabbit' else INK)
            a.path([(-8,24,72),(-4,27,72),(0,23,72),(4,27,72),(8,24,72)],2.5,COCOA)


CAST={
 # coat, trousers, hair, complexion
 'dad':(BLUE,NAVY,'49303a','ffd4a9'),'mom':(ROSE,RED,'834132','ffd6b1'),
 'grandma':(LILAC,PURPLE,'d6c6d5','ffd2a6'),'grandpa':(MINT,TEAL,'bcb9c6','ecaf80'),
 'kid':(SUN,BLUE,'80442b','ffcb91'),'uncle':(TEAL,NAVY,'422433','bb7750'),
 'aunt':(ROSE,PURPLE,'863b2d','e4a169'),'teacher':(PURPLE,NAVY,'4d3348','ffdcc5'),
 'doctor':(WHITE,TEAL,'573636','e8ac7d'),'firefighter':(RED,NAVY,'6c3228','ffce9e'),
 'police':(BLUE,NAVY,'3f2c29','d38d58'),'chef':(WHITE,COCOA,'9e523c','ffddb8'),
 'baby':(SKY,BLUE,'9f4a24','ffd9ad'),'terri':('ff7960',RED,'3e2330','ffd0a0'),
 'mom-chef':(WHITE,ROSE,'834132','ffd6b1'),
 'racer':(RED,NAVY,'583422','ffd7ad'),'thief':(NAVY,BLACK,'56352e','ffcf99')
}

def person(a,k,step=0,wave=0,riding=False,cap=PURPLE,cuffed=False,driving=False):
    shirt,pants,hair,skin=CAST[k]
    b=a.ball
    female=k in ('mom','mom-chef','aunt','teacher','doctor','terri')
    long=k in ('mom','mom-chef','teacher','doctor')
    if long:a.box(0,110,-27,153,151,70,hair,46)
    for i in (-1,1):
        if driving:continue
        if riding:
            if i==1:
                a.rod((-8,179,5),(23,193,45),41,pants)
                a.rod((23,193,45),(14,226,46),31,pants)
                b(20,227,47,62,31,45,RED)
                b(20,238,47,63,12,46,WHITE)
            continue
        dx=i*(26+step*25)
        foot=214-max(0,-i*step)*11
        a.rod((i*23,184,0),(dx,foot,i*step*11),33,pants)
        b(dx,foot+10,i*step*11+5,46,29,65,RED if k in ('terri','kid') else pants)
        b(dx,foot+19,i*step*11+7,47,13,66,WHITE)
    a.box(0,164,0,98,80,76,shirt,27,t=.06)
    for i in (-1,1):
        if driving:
            a.rod((i*45,148,0),(i*48,164,42),29,shirt)
            a.rod((i*48,164,42),(i*41,148,83),26,shirt)
            b(i*41,148,83,33,32,30,skin)
            continue
        if cuffed:
            a.rod((i*45,148,0),(i*58,180,24),31,shirt)
            a.rod((i*58,180,24),(i*31,173,62),29,shirt)
            b(i*27,171,76,35,35,35,skin)
            # Chunky silver wrist bands with blue enamel locks and a gold link.
            for r,col,z in [(48,NAVY,87),(41,'c3d8f7',91),(30,INK,95),(24,skin,98)]:
                b(i*30,171,z,r,r,12,col)
            b(i*36,157,99,16,7,5,WHITE,rz=i*20)
            a.box(i*29,190,97,26,17,13,BLUE,5)
            b(i*29,190,104,8,8,5,NAVY)
            a.rod((i*23,191,97),(0,195,97),8,GOLD)
            b(0,194,97,15,15,10,SUN)
            continue
        raised=wave and i==1
        x=78 if raised else i*59+step*18*i
        y=103 if raised else 182-abs(step)*6
        z=54 if raised else i*step*16+8
        a.rod((i*42,145,0),(x,y,z),28,shirt)
        b(x,y+(-5 if raised else 4),z,30,32,31,skin)
    if k in ('terri','kid','mom-chef','chef'):
        a.box(0,173,34,63,50,16,WHITE if k=='mom-chef' else pants,9)
        for i in (-1,1):
            a.rod((i*28,132,27),(i*24,158,38),12,pants)
            b(i*24,158,46,10,10,6,GOLD)
        star(a,0,178,47,13)
    elif k=='thief':
        for y in (150,174,193):a.box(0,y,0,102,11,80,WHITE,5)
        if not cuffed:
            b(-57,155,-34,112,113,103,GOLD)
            b(-77,99,-34,60,47,44,ORANGE,t=-.38)
            star(a,-90,158,10,20)
    elif k=='racer':
        a.box(0,167,40,20,63,8,WHITE)
    elif k=='doctor':
        a.box(0,168,40,34,12,5,RED,3)
        a.box(0,168,40,12,34,5,RED,3)
    elif k=='firefighter':
        a.box(0,181,0,102,11,80,SUN,5)
    else:
        for i in (-1,1):b(i*11,146,40,28,21,15,GOLD if k=='dad' else MILK,rz=i*-24)
        for y in (165,181):b(0,y,38,9,9,8,WHITE)
    with a.at(0,82,4,rx=6):
        if k=='grandma':b(0,-51,-7,65,54,58,hair)
        for i in (-1,1):
            if k in ('aunt','terri'):
                b(i*72,-22,-16,48,62,54,hair,rz=i*25)
                b(i*61,-39,1,21,22,22,ROSE)
            b(i*63,11,5,29,36,31,skin)
        if k!='baby':b(0,-6,-7,147,137,125,hair)
        a.box(0,5,13,131,115,108,skin,51)
        if k=='baby':
            b(0,-44,16,39,35,39,hair,rz=25)
        else:
            b(0,-38,10,138,62,112,hair)
            if k=='terri':
                a.box(0,-32,53,108,35,23,hair,14)
            else:
                for i in (-1,1):
                    b(i*34,-36,43,84 if i<0 else 71,43,39,hair,rz=i*22)
                    if long:b(i*59,-8,26,23,63,40,hair,rz=i*-12)
        if k in ('mom','teacher','aunt'):
            for i in (-1,1):b(41+12*i,-42,61,26,26,19,RED if k=='mom' else ROSE)
            b(41,-42,70,15,15,13,SUN)
        for i in (-1,1):
            if wave==2:
                a.path([(i*26+u,7-5*(1-(u/7)**2),65) for u in (-7,-3,0,3,7)],4,INK)
            else:
                b(i*26,5,64,14,19,10,INK)
                b(i*26-2,1,68,5,5,3,WHITE)
            b(i*40,20,59,19,10,6,BLUSH,ry=i*30)
            if female:a.rod((i*31,2,65),(i*35,0,63),3.5,INK)
        if k in ('grandma','grandpa','teacher','dad'):
            for i in (-1,1):
                with a.at(i*26,6,70):
                    for j in range(16):
                        with a.at(rz=22.5*j):a.rod((-4,-19,0),(4,-19,0),3.4,COCOA)
            a.rod((-7,5,70),(7,5,70),4,COCOA)
        if cuffed:
            b(0,26,68,15,18,6,'923540')
        elif k=='grandpa':
            for i in (-1,1):b(i*12,26,66,32,15,14,WHITE,rz=16*i)
        elif k=='baby':
            b(0,25,69,40,29,11,MINT)
            b(0,25,78,22,20,14,ROSE)
        else:
            a.path([(-9,25,65),(-5,29,64),(0,30,64),(5,29,64),(9,25,65)],4,'923540')
        if k=='thief':
            b(0,-47,0,155,90,141,{PURPLE:'803c93',TEAL:'107d78',ORANGE:'e65024'}[cap])
            a.drum(0,-29,3,159,24,148,cap,10)
            a.box(0,5,64,119,38,11,INK,15)
            for i in (-1,1):
                b(i*26,5,71,29,26,9,WHITE)
                b(i*26,5,76,15,20,6,INK)
                b(i*26-2,1,80,5,5,4,WHITE)
        if k=='racer':
            b(0,-28,-14,177,142,154,RED)
            a.drum(0,-36,6,185,18,159,WHITE,8)
            for i in (-1,1):b(i*73,8,0,30,77,73,RED)
            star(a,0,-51,78,18)
        if k in ('police','firefighter','kid','uncle'):
            c={'police':NAVY,'firefighter':RED,'kid':SUN,'uncle':ORANGE}[k]
            b(0,-40,3,154,72,143,c)
            a.drum(0,-31,13,164,18,151,c if k!='police' else INK,8)
            if k=='uncle':b(0,-72,0,34,33,34,SUN)
            else:star(a,0,-49,72,16)
        if k in ('chef','mom-chef'):
            a.drum(0,-46,0,138,37,137,WHITE,9)
            for i in (-1,0,1):b(i*40,-63-8*(i==0),16,74,54,91,WHITE)
        if k=='doctor':
            a.drum(0,-38,0,146,21,143,WHITE,7)
            b(20,-39,69,37,37,15,TEAL)
            b(20,-39,76,21,21,9,WHITE)

def farm_poses():
    # See AnimalFarmScene for the eight pose indices. Each frame articulates
    # paws, feet and head on the original model before the lighting pass.
    frame=160
    sheet=Image.new('RGBA',(frame*8,frame*8))
    poses=[{},dict(step=1),dict(step=-1),dict(nod=18,blink=True),
           dict(nod=-10,wave=.96,blink=True),dict(tilt=14,wave=.48),
           dict(tilt=-14,wave=.48),dict(nod=-8,wave=1)]
    for row,k in enumerate(('cow','pig','sheep','chicken','rabbit','duck','goat','horse')):
        for i,pose in enumerate(poses):
            a=Scene(frame,frame)
            with a.at(80,24 if k=='rabbit' else 12,0,rx=-8,ry=-10,s=.55 if k=='rabbit' else .595):
                animal(a,k,**pose)
            sheet.paste(a.image(2,14),(i*frame,row*frame))
    sheet.save(OUT/'scene-farm-poses.webp',quality=94,method=4)

def render():
    farm_poses()
    for k in FUR:
        a=Scene()
        with a.at(128,30 if k=="rabbit" else 15,0,rx=-8,ry=-13,s=.86 if k=="rabbit" else .91):
            animal(a,k)
        a.save('teddy-bear' if k=='teddy' else 'animal-'+k)
    for k in CAST:
        a=Scene(512,512)
        with a.at(256,27,0,rx=-7,ry=-10,s=1.87): person(a,k)
        if k in ('terri','dad','mom','mom-chef'):a.save('character-'+k)
        if k not in ('terri','aunt','kid','uncle','mom-chef'):a.save('person-'+k)
        if k in ('terri','baby','mom-chef'):continue
        sheet=Image.new('RGBA',(384,384))
        for n in range(11):
            frame=Scene(96,128)
            if n<9:
                step=sin(pi*n/4)
                with frame.at(48,8-abs(step)*2,0,rx=-7,ry=-18,s=.48):
                    person(frame,k,step)
            else:
                with frame.at(48,12,0,rx=-7,s=.67):
                    person(frame,k,wave=n-8)
            sheet.paste(frame.image(2,13),(n%4*96,n//4*128))
        sheet.save(OUT/f'traveler-{k}.webp',quality=94)
