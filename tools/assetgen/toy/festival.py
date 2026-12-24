"""Scenery, characters and live 3D landmark meshes share the same model definitions."""
import json, random
from studio import *
from friends import animal, person, CAST
from scenery import tree, pine, house, flower
from outdoors import canvas
import park, attractions

def castle(a):
    for x in [-80,80,-40,40,0]:
        h=76+(80-abs(x))*1.1
        with a.at(x,0,-36 if abs(x)<80 else 0):
            dye=ROSE if abs(x)==40 else '5b79ef'
            a.drum(0,-h/2,0,52,h,52,'ffdeb3',5)
            for y in [-h+15,-12]:a.drum(0,y,0,55,10,55,'ff9890')
            a.drum(0,-h,0,65,15,65,GOLD)
            a.drum(0,-h-26,0,37,56,37,dye,4,t=.87)
            a.ball(0,-h-53,0,13,13,13,SUN)
            a.box(0,-h+40,26,17,28,5,WHITE,7)
            a.box(0,-h+40,29,11,22,5,TEAL,5)
            if x==0:
                a.drum(0,-h-72,0,4,39,4,OAK)
                a.box(16,-h-84,0,32,19,5,RED,3)
    a.box(0,-39,16,132,85,63,'ffae99',12)
    a.box(0,-86,17,142,18,69,MILK,9)
    for w,c,z in [(72,WHITE,49),(59,'79405e',57)]:
        a.box(0,-27,z,w,62,12,c,8)
        a.drum(0,-48,z,w,12,w,c,rx=90)
    star(a,0,-97,61,22)
    for x in [-49,49]:
        a.box(x,-51,52,20,47,6,'5982e8',2)
        star(a,x,-51,58,8)
        a.ball(x,-80,56,13,13,13,SUN)

def models():
    result={}
    for key,draw,angle in [('animal-farm',park.farm,4),('train-travel',park.rail,-4),('aquarium',park.aquarium,-8),
        ('bumper-cars',park.cars,-4),('claw-machine',park.claw,15),('cooking',park.kitchen,0),
        ('music',park.music,-5),('drawing',park.art,-12),('blocks',park.blocks,-14),
        ('animal-hospital',park.clinic,7),('mart',park.mart,-5),('garden',park.greenhouse,10),('fire',park.fire,-8),
        ('gate',castle,-5),('carousel',None,7),('duck-boat',None,-7),('ice-cream',None,4)]:
        top=80 if key=='gate' else 0
        a=Scene(512,560+top)
        with a.at(256,435+top,0,rx=-18,ry=angle,s=2):
            if draw:draw(a)
            else:attractions.landmark(a,key)
        # Preserve the primitive axes for the runtime mesh. Coordinates are relative
        # to each building's footprint, with +Y down in the offline renderer.
        result[key]=[[round(float(v),4) for v in part] for part in a.parts]
        for part in result[key]:part[1]-=top
        a.save('scene-place-'+key,radius=21)
    (ROOT/'src/three/play/parkModels.json').write_text(json.dumps(result,separators=(',',':'))+'\n')

def march():
    for name in ['terri','mom','dad','tiger','lion','rabbit','cow','police','grandpa','penguin','bear',
                 'chef','elephant','monkey','panda','horse','duck','doctor','grandma','sheep','firefighter','kid']:
        sheet=Image.new('RGBA',(8*120,2*144))
        for n in range(16):
            t=2*pi*(n%8)/8
            a=Scene(120,144)
            with a.at(60,20 if name=='rabbit' else 11,0,rx=-7,ry=30 if n<8 else 30+45*(n-8),s=.47 if name=='rabbit' else .51):
                draw=person if name in CAST else animal
                draw(a,name,step=sin(t),wave=int(n>=8))
                if name in ['lion','tiger','terri','rabbit']:
                    with a.at(0,-3,0,rz=8):
                        a.drum(0,8,0,104,11,98,NAVY)
                        a.drum(0,-3,0,90,32,88,RED if name in ['terri','lion'] else TEAL)
                        a.drum(0,5,0,94,9,90,GOLD)
                        star(a,0,-7,45,12)
            sheet.paste(a.image(radius=12),((n%8)*120,(n//8)*144))
        sheet.save(OUT/('march-'+name+'.webp'),quality=91,method=4)

def rides():
    for i,name in enumerate(['kid','mom','dad','grandma','teacher','firefighter']):
        if name=='kid':
            a=Scene(320,320)
            with a.at(160,17,0,rx=-7,ry=-10,s=1.17):person(a,name)
            a.save('person-kid')
        a=Scene(320,368)
        with a.at(160,12,0,s=1.4,ry=19):person(a,name,riding=True)
        a.save('rider-'+name)
    a=Scene(416,400)
    with a.at(210,342,0,s=1.68,ry=13,rx=-12):
        house(a,TEAL)
        with a.at(0,-100,82,s=.35):
            a.ball(0,-26,0,112,105,89,SUN)
            a.ball(0,-12,43,61,24,32,ORANGE)
            for x in [-21,21]:a.ball(x,-34,40,12,14,10,INK)
    a.save('duck-house')
    for mood in ['happy','worried','watch']:
        a=Scene(268,280)
        with a.at(131,33,0,s=.98,ry=-13,rx=-6):
            animal(a,'duck',wave=int(mood=='happy'))
            for side in [-1,1]:
                if mood=='worried':
                    a.ball(side*34,70,67,27,7,8,COCOA,rz=side*28)
                    a.ball(side*35,111,67,12,26,10,BLUE,t=.33)
                if mood=='happy':
                    a.ball(side*31,90,67,26,24,12,SUN)
                    a.path([(side*31+j*11,90+j*j*6,75) for j in (-1,0,1)],5,INK)
            with a.at(36,20,52,s=1.2):attractions.rosette(a,ROSE)
        a.save('duck-mom-'+mood)
    a=Scene(1260,490)
    with a.at(630,248,0,rx=-14):
        a.drum(0,90,0,1192,65,830,'dc434b',25)
        a.drum(0,64,0,1197,23,837,GOLD,10)
        a.drum(0,48,0,1174,29,818,'ffc578',12)
        a.drum(0,30,0,1114,18,780,'ffdf96')
        for i in range(40):
            with a.at(ry=i*9):
                a.rod((0,20,114),(0,20,385),9,'ffae63')
            a.ball(591*sin(i*pi/20),93,415*cos(i*pi/20),18,18,18,MILK)
        a.drum(0,-100,0,119,335,119,RED,12)
        for y in range(-240,33,55):a.drum(0,y,0,133,19,133,GOLD,8)
    a.save('scene-roundabout')
    a=Scene(1260,260)
    with a.at(630,90,0,rx=-6):
        a.drum(0,-24,0,647,148,486,RED,18,t=.83)
        for i in range(23):
            t=(i-11)*pi/22
            x=568*sin(t)
            a.ball(x,38,370*cos(t),136,71,94,RED if i%2 else WHITE)
            a.ball(x,34,370*cos(t)+46,23,23,16,SUN)
        a.box(0,9,393,1192,25,28,GOLD,12)
    a.save('scene-canopy')

def render():
    models()
    march()
    rides()
    for town in [False,True]:grounds(town)

def grounds(town):
    a=canvas()
    rand=random.Random(29)
    zone='town' if town else 'park'
    places=json.loads((ROOT/'src/data/districts.json').read_text())[zone]
    a.box(640,360,-2200,2100,1150,96,'84dbfa')
    for x,y in [(-110,21),(260,24),(742,-31),(1140,15),(1450,-9)]:
        for i in (-1,0,1):a.ball(x+i*53,y+abs(i)*19,-1740,112,82,85,WHITE)
    for i in range(17):
        x=i*118-300
        if town:
            h=rand.randint(75,168)
            a.box(x,120,-1560,128,h,90,rand.choice([SKY,PINK,CREAM,MINT]),19)
            for j in range(4):
                for k in range(3):a.box(x-35+k*35,139-h/2+j*25,-1510,22,17,7,WHITE)
        else:
            a.ball(x,138,-1510,274,rand.randrange(110,214),175,rand.choice(['75cdb2','79d596','91df98']))
    a.box(640,520,-1320,1960,874,95,'bde495' if town else '9fdd7f')
    # Rounded hedges at the park boundaries and a tree-lined skyline.
    for j in range(-6,33):
        a.ball(49*j,92,-1200,91,rand.randint(34,70),55,rand.choice(['50be88','5ecc7d','8ede69']))
    for i in range(170):
        x,y=rand.randint(-195,1480),rand.randrange(144,595)
        a.ball(x,y,-1250,rand.randrange(15,55),rand.randrange(5,18),5,'b5e88d' if not town else 'ccefa0')
    # Broad winding footpaths with cream edges.
    def trail(points,width,shade,edge,z):
        for dz,w,c in [(0,width+9,edge),(15,width,shade)]:
            a.path([(x,y,z+dz) for x,y in points],w,c)
    for row in ([places[:3],places[3:]] if town else [places[:4],places[4:9],places[9:]]):
        trail([(x,y+33) for _,x,y,s in row],60 if town else 36,'ffdeb0','fff7ce',-1130)
    for key,x,y,s in places:
        dest=min([p for p in places if p[2]>y+95],key=lambda p:abs(p[1]-x),default=['',x+26,644,1])
        trail([(x,y+32),((x+dest[1])*.5,y+65),(dest[1],dest[2]+26)],50 if town else 36,'ffdeb0','fff7ce',-1130)
        if y<270:trail([(x,y+30),(x-24,103)],34,'ffdeb0','fff7ce',-1130)
        if key in ['aquarium','duck-boat']:
            for i in range(3):
                a.ball(x,y+37,-1010+7*i,234-i*13,94-i*9,12,[MILK,TEAL,'52ddf7'][i])
        else:
            w=255 if key=='gate' else 214*s
            a.ball(x,y+46,-1010,w,83*s,27,'fff2c9')
            a.ball(x,y+44,-994,w-11,79*s,24,'ffce99' if town else 'ffd696')
        a.ball(x,y+44,-975,178*s,56*s,12,'c69b70' if key not in ['aquarium','duck-boat'] else '33adb8')
    # Foreground and distant portions of the same processional avenue.
    road='ffad92' if town else 'ffc787'
    for side in (-1,1):
        for end,h in [(-1,45),(1,102)]:
            # Continuously vary the width as the path recedes into the distance.
            for edge,z,color in [(9,-941,'78c06a'),(6,-927,MILK),(3,-915,'e09156'),(0,-897,road)]:
                grid=[]
                for j in range(77):
                    angle=min(1,max(0,(j-36)/24))*pi/2
                    x=640+side*(min(j,36)*14+106*sin(angle))
                    y=382+end*(min(16,76-j)*10.9+106*cos(angle))
                    w=h/2+(34-h/2)*sin(angle)+edge
                    grid.append([(x+256+sign*side*w*sin(angle),y+120+sign*end*w*cos(angle),z,0,0,1) for sign in [-1,1]])
                    if edge==0 and j%2==1:
                        for sign in [-1,1]:
                            a.box(x+sign*side*(w-5)*sin(angle),y+sign*end*(w-5)*cos(angle),z+8,
                                  18 if j<36 else 10,5,5,WHITE if j%4==1 else GOLD,2,rz=-side*end*angle*180/pi)
                a.surfaces.append((np.array(grid),color))
    for j in range(-8,9):a.box(640+j*57,663,-893,3,81,4,'f9b375',2,rz=9)
    for side in [-1,1]:
        for j in range(14):
            y=110+j*42
            x=640+side*rand.randint(759,869)
            with a.at(x,y,-616+j*22,rx=-16,ry=side*23,s=rand.uniform(.72,1.12)):
                if j%3==0:house(a,rand.choice([RED,BLUE,ROSE]))
                else:pine(a) if j%2 else tree(a)
    coords=([(100,238),(383,260),(462,315),(821,303),(912,236),(1206,240),(96,452),(155,549),(460,488),(803,505),(1143,493),(1171,420)] if town else
            [(91,221),(291,249),(560,210),(721,192),(990,230),(1196,230),(95,452),(261,396),(511,384),(768,404),(1023,395),(1180,464),(131,541),(451,532),(809,525),(1169,518)])
    for i,(x,y) in enumerate(coords):
        for j in range(2):
            with a.at(x+j*35-17,y+j*17,-615,rx=-18,s=(.6 if town else .45)-.12*j):
                if (i+j)%3==0:pine(a)
                else:tree(a,rand.choice([GREEN,'37b782','76cd57','faa0af']))
            a.ball(x+j*26-17,y+5+j*16,-578,56,19,15,'5ebc68')
    for i in range(110):
        x,y=rand.randrange(-100,1350),rand.randrange(150,597)
        if min(abs(x-30),abs(x-1250))<40:continue
        if any(abs(x-px)<91*s and abs(y-py)<69*s for _,px,py,s in places):continue
        for j in range(3):
            with a.at(x+j*13,y+rand.randint(-6,6),-480,rx=-42,s=rand.uniform(.42,.66)):flower(a,rand.choice([WHITE,ROSE,SUN]))
    for x in range(-215,1550,44):
        a.ball(x,745+rand.randint(-12,9),-240,85,69,62,rand.choice([GREEN,LEAF,'7cd86f']))
        with a.at(x,732,-194,rx=-44,s=.63):flower(a,rand.choice([PINK,WHITE,SUN]))
    for x in [-58,92,465,811,1187,1338]:
        a.drum(x,563,-431,10,81,10,TEAL)
        a.drum(x,604,-431,26,17,26,TEAL)
        a.ball(x,522,-431,27,30,27,MILK)
        a.drum(x,510,-431,33,17,33,RED,4,t=.5)
        a.ball(x,498,-431,10,10,10,GOLD)
    a.save('scene-district-'+zone,radius=32)

if __name__=='__main__':
    from build import manifest
    compile_renderer()
    render()
    manifest()
