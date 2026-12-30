"""Scenery, characters and live 3D landmark meshes share the same model definitions."""
import json, random
from studio import *
from friends import animal, person, CAST
from scenery import tree, pine, house, flower
from outdoors import canvas
import park, attractions
import midway
from promenade import paths, avenue, fountain, lake

def castle(a):
    for x in [-80,80,-40,40,0]:
        h=76+(80-abs(x))*1.1
        with a.at(x,0,-36 if abs(x)<80 else 0):
            dye='ed568a' if abs(x)==40 else '5365dc'
            a.drum(0,-h/2,0,52,h,52,'fff0cd',5)
            for j in [-1,1]:
                a.box(j*17,-h+41,20,6,26,7,ROSE,2)
            for y in [-h+15,-12]:a.drum(0,y,0,55,10,55,'ff9890')
            a.drum(0,-h,0,65,15,65,GOLD)
            a.drum(0,-h-26,0,34,56,34,dye,4,t=.88)
            a.drum(0,-h-17,0,48,5,48,'ffce55',2)
            if abs(x)==80:
                a.drum(0,-h-65,0,3,32,3,GOLD)
                a.box(12,-h-74,0,24,13,6,RED,3)
                a.ball(0,-h-81,0,7,7,7,SUN)
            a.ball(0,-h-53,0,13,13,13,SUN)
            a.box(0,-h+40,26,17,28,5,WHITE,7)
            a.box(0,-h+40,29,11,22,5,TEAL,5)
            if x==0:
                a.drum(0,-h-72,0,4,39,4,OAK)
                a.box(16,-h-84,0,32,19,5,RED,3)
    a.box(0,-39,16,132,85,63,'ffae99',12)
    a.box(0,-86,17,142,18,69,MILK,9)
    for x in range(-60,61,20):
        a.box(x,-98,44,13,19,15,WHITE,3)
    for w,z,color in [(61,51,GOLD),(52,55,WHITE),(45,58,'6177dd')]:
        a.drum(0,-98,z,w,10,w,color,rx=90)
    for w,c,z in [(72,WHITE,49),(59,'79405e',57)]:
        a.box(0,-27,z,w,62,12,c,8)
        a.drum(0,-48,z,w,12,w,c,rx=90)
    star(a,0,-98,66,17)
    for x in [-49,49]:
        a.box(x,-51,52,20,47,6,'5982e8',2)
        star(a,x,-51,58,8)
        a.ball(x,-80,56,13,13,13,SUN)

def models():
    midway.parts()
    result={}
    for key,draw,angle in [('animal-farm',park.farm,4),('train-travel',park.rail,-4),('aquarium',park.aquarium,-8),
        ('bumper-cars',park.cars,-4),('claw-machine',park.claw,15),('cooking',park.kitchen,0),
        ('music',park.music,-5),('coaster',park.coaster,5),('wheel',midway.wheel,0),('drawing',park.art,-12),('blocks',park.blocks,-14),
        ('animal-hospital',park.clinic,7),('mart',park.mart,-5),('garden',park.greenhouse,10),('fire',park.fire,-8),
        ('police',park.police,-8),('gate',castle,-5),('carousel',None,7),('duck-boat',None,-7),('ice-cream',None,4)]:
        top=80 if key=='gate' else 0
        a=Scene(512,560+top)
        with a.at(256,435+top,0,rx=-18,ry=angle,s=2):
            if draw:draw(a)
            else:attractions.landmark(a,key)
        # Preserve the primitive axes for the runtime mesh. Coordinates are relative
        # to each building's footprint, with +Y down in the offline renderer.
        result[key]=a.model_parts()
        for part in result[key]:part[1]-=top
        a.save('scene-place-'+key,radius=21)
    (ROOT/'src/three/play/parkModels.json').write_text(json.dumps(result,separators=(',',':'))+'\n')

def march(names=None):
    for name in names or ['terri','mom','dad','tiger','lion','rabbit','cow','police','racer','grandpa','penguin','bear',
                 'chef','elephant','monkey','panda','horse','duck','doctor','grandma','sheep','firefighter','kid','teacher','uncle']:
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

def patrol():
    for name,cap in [('thief',PURPLE),('thief-mint',TEAL),('thief-orange',ORANGE)]:
        sheet=Image.new('RGBA',(8*160,2*192))
        for n in range(16):
            a=Scene(160,192)
            with a.at(80,15,0,rx=-6,ry=26 if n<8 else 8,s=.68):
                person(a,'thief',step=sin(n*pi/4),cap=cap,cuffed=n>=8)
            sheet.paste(a.image(radius=12),((n%8)*160,(n//8)*192))
        sheet.save(OUT/('march-'+name+'.webp'),quality=93,method=4)

def station(a):
    a.box(0,-54,0,168,108,90,WHITE,12)
    a.box(0,-96,0,182,28,103,BLUE,10)
    a.box(0,-32,43,71,72,9,NAVY,10)
    a.box(0,-5,55,82,10,25,'b1dcfa',4)
    for i in (-1,1):
        a.box(i*58,-44,46,32,47,8,SKY)
        a.box(i*58,-45,51,33,6,6,WHITE)
        a.drum(i*47,-118,0,32,24,32,RED if i<0 else BLUE,9)
    a.drum(0,-98,54,58,12,58,NAVY,rx=90)
    star(a,0,-98,63,21)

def streets():
    # Repeatable diorama tiles, with a clear lane on all four edges.
    for i,shop in enumerate([None,park.mart,park.clinic,None,park.fire,station,None,park.kitchen]):
        a=Scene(384,288)
        a.box(192,156,-168,280,180,22,'7296a2',38)
        a.box(192,149,-149,280,180,20,MILK,38)
        a.box(192,147,-134,256,157,20,'a5da77' if i%2 else '8ed58c',30)
        a.box(192,200,-119,47,56,8,CREAM,6)
        for side in (-1,1):
            with a.at(192+side*96,153+side*23,-40,rx=-20,s=.51):
                if (i+side)%3:tree(a,LEAF if side<0 else GREEN)
                else:pine(a)
            for j in range(3):
                with a.at(192+side*(44+20*j),201-j%2*9,36,rx=-43,s=.67):
                    flower(a,[WHITE,SUN,ROSE][(j+i)%3])
        if i==6:
            with a.at(0,0,530):fountain(a,192,156,1.03)
        else:
            with a.at(192,161,0,rx=-23,ry=0 if i==5 else 12 if i%2 else -14,s=.96 if shop else .76):
                if shop:shop(a)
                else:house(a,ROSE if i==0 else TEAL)
        a.save('patrol-'+str(i),radius=15)

def render():
    build_map()
    from express import toys
    toys(castle)
    patrol()
    streets()
    march()
    rides()

def build_map():
    models()
    for zone,path in paths().items():grounds(zone,path)

def grounds(zone,path):
    a=canvas()
    rand=random.Random(29)
    town=zone=='town'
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
    # Connect each play area to the nearest stretch of the parade.
    for key,x,y,s in places:
        base=np.array([x,y+40*s])
        dest=path[np.argmin(np.linalg.norm(path-base,axis=1))]
        for w,z,c in [(25,-1120,'fff7ce'),(19,-1100,'ffe0af')]:
            a.rod((*base,z),(*dest,z),w,c)
        if key in ['aquarium','duck-boat']:
            for i in range(3):
                a.ball(x,y+37,-1010+7*i,234-i*13,94-i*9,12,[MILK,TEAL,'52ddf7'][i])
        else:
            w=255 if key=='gate' else 214*s
            a.ball(x,y+46,-1010,w,83*s,27,'fff2c9')
            a.ball(x,y+44,-994,w-11,79*s,24,'ffce99' if town else 'ffd696')
        a.ball(x,y+44,-975,178*s,56*s,12,'c69b70' if key not in ['aquarium','duck-boat'] else '33adb8')
    # The central gate opens onto a round sunburst plaza.
    cy=366 if town else 500
    for w,z,col in [(213,-926,WHITE),(202,-920,'ffb879'),(187,-914,'ffe2ae')]:
        a.ball(640,cy,z,w,w*.56,6,col)
    avenue(a,path,town)
    for j in range(12):
        t=pi*j/6
        a.ball(640+87*sin(t),cy+47*cos(t),-905,9,6,5,WHITE)
    # The park fountain already has a star directly over the centre tile.
    if town:
        with a.at(640,cy,-882,rx=-54):star(a,0,0,0,35)
        for x in [406,874]:fountain(a,x,349,.85)
    else:
        fountain(a,640,565,.79)
        lake(a)
    for side in [-1,1]:
        for j in range(14):
            y=110+j*42
            x=640+side*rand.randint(759,869)
            with a.at(x,y,-616+j*22,rx=-16,ry=side*23,s=rand.uniform(.72,1.12)):
                if j%3==0:house(a,rand.choice([RED,BLUE,ROSE]))
                else:pine(a) if j%2 else tree(a)
    coords=([(52,271),(305,127),(520,128),(267,499),(495,425),(47,674)] if town else
            [(25,296),(166,302),(237,142),(491,168),(540,226),(37,501),(272,565),(476,676)])
    for side in [-1,1]:
        for i,(u,y) in enumerate(coords):
            x=640+side*(u-640)
            if not town and x>760 and y>600:continue
            for j in range(2):
                with a.at(x+j*35-17,y+j*17,-615,rx=-18,s=(.67 if town else .51)-.13*j):
                    if (i+j)%3==0:pine(a)
                    else:tree(a,rand.choice([GREEN,'37b782','76cd57','faa0af']))
                a.ball(x+j*26-17,y+5+j*16,-578,56,19,15,'5ebc68')
    if not town:
        for j,(x,y) in enumerate([(1055,638),(1112,604),(1166,631),(1201,597)]):
            a.ball(x,y,-619,105,30,14,'73c681')
            with a.at(x,y,-610+j*16,rx=-18,s=.66):
                if j%2:pine(a)
                else:tree(a,'76cd57')
    for i in range(200):
        x,y=rand.randrange(-100,1350),rand.randrange(108,695)
        if town and 294<min(x,1280-x)<520 and 263<y<400:continue
        if town and 488<x<787 and 487<y<600:continue
        if not town and 542<x<991 and y>495:continue
        if np.min(np.linalg.norm(path-[x+13,y],axis=1))<42+y*.025:continue
        if any(abs(x+13-px)<93*s and abs(y-py)<69*s for _,px,py,s in places):continue
        for j in range(3):
            with a.at(x+j*13,y+rand.randint(-6,6),-480,rx=-42,s=rand.uniform(.42,.66)):flower(a,rand.choice([WHITE,ROSE,SUN]))
    for x in range(-215,1550,44):
        a.ball(x,745+rand.randint(-12,9),-240,85,69,62,rand.choice([GREEN,LEAF,'7cd86f']))
        with a.at(x,732,-194,rx=-44,s=.63):flower(a,rand.choice([PINK,WHITE,SUN]))
    # Festival pennants frame the entry without blocking the path.
    for side in [-1,1]:
        for x,y in [(326,683),(12,562)] if not town else [(277,657),(49,482)]:
            with a.at(640+side*(x-640),y,-435):
                a.drum(0,-50,0,7,100,7,TEAL)
                a.drum(0,0,0,21,12,21,TEAL)
                a.ball(0,-101,0,14,14,14,SUN)
                for j,col in enumerate([ROSE,SKY,GOLD]):
                    a.box(9+j*12,-86+j*3,0,13,25,6,col,3)
    a.save('scene-district-'+zone,radius=32)

if __name__=='__main__':
    from build import manifest
    compile_renderer()
    render()
    manifest()
