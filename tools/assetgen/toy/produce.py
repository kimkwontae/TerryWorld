from studio import *

FOOD='apple peach orange tomato lemon corn carrot grass hay banana pineapple strawberry bread grapes watermelon shrimp fish'.split()
FISH='blue tropical blowfish shark dolphin'.split()

def leaf(a,x,y,z,angle,size=60,c=GREEN):
    with a.at(x,y,z,rz=angle,s=size/60):
        a.ball(0,-28,0,30,64,15,c,t=.2)
        a.rod((0,-4,6),(0,-38,7),3,LIME)

def fruit(a,k):
    b=a.ball
    if k in ('apple','peach','orange','tomato','lemon'):
        c=dict(apple='ed3446',peach='ff8a7b',orange='ff941c',tomato='ff513e',lemon='ffdf29')[k]
        if k in ('apple','peach'):
            for i in (-1,1):b(i*29,24,0,130,161,148,c,t=-.13,rz=i*13)
        else:b(0,20,0,192,164,174,c)
        if k=='lemon':
            b(-90,20,0,37,48,42,c)
            b(90,20,0,37,48,42,c)
        if k=='tomato':
            for i in range(6):
                with a.at(0,-57,0,ry=60*i):b(0,0,27,32,18,77,LEAF,rx=-16)
        a.rod((0,-46,0),(8,-89,0),12,COCOA if k!='tomato' else LEAF)
        leaf(a,5,-72,0,74 if k!='tomato' else 64,74 if k!='tomato' else 28)
    elif k=='corn':
        b(0,-10,0,98,192,97,GOLD)
        for j in range(8):
            for i in range(12):
                with a.at(ry=i*30):b(0,65-20*j,45-max(0,j-5)*5,25,23,20,SUN if (j+i)%3 else 'ffcf35')
        for i in (-1,1):
            leaf(a,0,109,26,i*28,132,GREEN)
        leaf(a,0,109,42,-12,83,LIME)
    elif k=='carrot':
        a.drum(0,30,0,62,160,62,ORANGE,28,t=-.72)
        for j in range(4):
            b((-1)**j*15, -24+j*30,43-j*8,33-j*3,7,8,'df5421')
        for i in (-1,0,1):leaf(a,0,-32,0,i*29,77,LEAF if i else GREEN)
    elif k=='grass':
        for i in range(-3,4):
            with a.at(i*4,80,-abs(i)*5,rz=i*10):
                a.rod((0,0,0),(0,-80,0),13,GREEN)
                leaf(a,0,-28,0,0,155-abs(i)*10,[LEAF,GREEN,LIME][i%3])
        a.drum(0,38,2,61,26,50,TAN,8)
    elif k=='hay':
        for i in range(3):
            with a.at(0,52-i*53,0):
                a.box(0,0,0,186,53,135,GOLD,17)
                for j in (-1,1):a.rod((-74,j*10,66),(74,j*10,66),7,CREAM)
        for i in (-1,1):a.box(i*54,0,0,19,167,144,OAK,8)
    elif k=='banana':
        for i in (-1,1):
            with a.at(0,i*9,i*18,rz=i*7,s=.81):
                for j in range(19):
                    with a.at(0,-100,0,rz=-65+j*7):
                        b(0,144,0,72,66-abs(j-9)*4,60-abs(j-9)*3,SUN if i==1 else GOLD,rz=0)
        a.rod((-100,-34,0),(-96,-56,0),23,LIME)
        b(-96,-60,0,25,15,23,COCOA)
    elif k in ('pineapple','strawberry'):
        pine=k=='pineapple'
        c=GOLD if pine else RED
        b(0,20,0,150 if pine else 172,171,147,c,t=0 if pine else -.29)
        for j in range(4):
            for i in range(-2,3):
                x=(i+.28*(j%2))*26
                y=-24+j*33
                v=1-((y-20)/86)**2-(x/(75 if pine else 86-(y-20)*.29))**2
                if v>.11:b(x,y,74*v**.5,19 if pine else 7,22 if pine else 12,9,ORANGE if pine else SUN,rz=i*-10)
        for i in range(-2,3):leaf(a,0,-48,0,i*(23 if pine else 48),65-abs(i)*5 if pine else 52,LEAF if i%2 else GREEN)
    elif k=='grapes':
        a.rod((0,-64,0),(10,-96,0),14,COCOA)
        leaf(a,5,-80,0,84,74)
        for j in range(4):
            for i in range(4-j):
                b((i-(3-j)/2)*43,-36+j*42,8+(-1)**i*8,62,62,64,PURPLE if (i+j)%3 else 'ac72e3')
    elif k=='watermelon':
        # Hemisphere of rind and a flat cut face.
        for i in range(65):
            with a.at(0,-42,0,rz=-77+i*154/64):
                b(0,95,0,34,90,82,LEAF if i%8<4 else GREEN)
                b(0,73,20,34,100,72,MILK)
                b(0,51,34,58,121,65,RED)
        for j in range(-2,3):b(j*34,18-abs(j)*12,67,10,19,5,INK,rz=j*-15)
    elif k=='bread':
        a.box(0,15,0,148,156,80,OAK,22)
        a.box(0,-45,0,189,83,83,OAK,36)
        a.box(0,12,37,126,135,19,CREAM,17)
        a.box(0,-45,38,164,60,20,CREAM,27)
        for x,y in ((-49,-48),(32,24),(-24,50),(38,-9)):b(x,y,47,11,10,4,TAN)
    elif k=='shrimp':
        for j in range(10):
            with a.at(0,0,0,rz=-55+j*22):
                b(0,-63,0,66-j*3,76-j*5,73-j*4,ORANGE if j%2==0 else 'ff9475')
        for i in (-1,1):b(5+i*21,82,10,49,54,22,RED,rz=i*42)
        b(-67,-41,33,13,16,8,INK)
        for i in (0,1):a.rod((-56,-65,0),(-103,-62+i*32,0),7,RED)
    elif k=='fish':fish(a,'blue')

def fish(a,k):
    puffer=k=='blowfish'
    shark=k=='shark'
    clown=k=='tropical'
    c=dict(blue='3ebaff',tropical='ff8533',blowfish='ffc639',shark='6384ad',dolphin='58c8cb')[k]
    b=a.ball
    fin=ORANGE if puffer else RED if clown else BLUE if k=='blue' else c
    height=179 if puffer else 135 if clown or k=='blue' else 104
    b(12,0,0,179,height,123,c,t=-.03)
    for i in (-1,1):
        b(-78,i*28,-6,50,85,24,fin,rz=-i*36)
    b(23,height*.28,16,144,height*.46,96,WHITE if not puffer else MILK)
    b(0,-height*.43,0,51,73,27,fin,rz=-28,t=.52)
    if clown:
        for x in (-33,13):
            b(x,0,0,35,139 if x>0 else 121,128 if x>0 else 111,WHITE)
    if puffer:
        for i in range(11):
            with a.at(12,0,0,rz=31*i):
                b(0,-91,0,18,27,16,ORANGE,t=.5)
        for i in range(4):b(-32+i*15,-35,-1+54,10,10,7,ORANGE)
    b(-6,17,56,62,37,23,fin,rz=-31)
    if k=='dolphin':b(86,17,13,78,37,68,c,rz=-6)
    if shark:
        for x in (-1,0,1):b(19+x*9,-5,61,4,22,6,NAVY,rz=-14)
    b(59,-10,51,21,25,13,INK)
    b(56,-15,58,7,7,4,WHITE)
    b(56,10,52,21,10,6,BLUSH)
    a.path([(73,10,48),(80,15,47),(88,13,43)],4,INK)

def dish(a,k):
    b=a.ball
    with a.at(128,163 if k=="orangeJuice" else 134,0,rx=-28,s=.9 if k=="orangeJuice" else 1):
        a.drum(0,20,0,216,28,216,SKY,13)
        a.drum(0,12,0,221,20,221,WHITE,9)
        if k in ('tomatoSoup','carrotSoup','stewedApple','fruitSalad'):
            a.drum(0,-13,0,144,68,144,TEAL if k!='carrotSoup' else ORANGE,17,t=-.28)
            a.drum(0,-46,0,190,11,190,WHITE,5)
            a.drum(0,-51,0,165,8,165,RED if k=='tomatoSoup' else GOLD,4)
            for i in range(9):
                with a.at(ry=i*140):
                    r=46 if k=='fruitSalad' else 23
                    b(0,-54,i*7,r,r,r,[RED,LIME,PURPLE,CREAM][i%4] if k=='fruitSalad' else [GREEN,CREAM][i%2])
        elif k=='orangeJuice':
            a.drum(0,-56,0,105,140,105,ORANGE,12,t=-.14)
            a.drum(0,-122,0,128,13,128,SUN,6)
            a.rod((0,-119,0),(39,-159,0),11,TEAL)
        elif k=='tomatoPizza':
            for j,c in enumerate((TAN,RED,SUN)):a.drum(0,-6-j*9,0,195-j*11,24,195-j*11,c,10)
            for j in range(6):
                with a.at(ry=j*60):
                    b(0,-38,56,39,12,39,RED)
                    b(17,-38,30,14,12,28,LEAF)
        elif k in ('fishSandwich','fruitToast'):
            for i,c in enumerate(([TAN,LEAF,SKY,WHITE,TAN] if k=='fishSandwich' else [TAN,MILK])):
                a.box(0,-12-i*16,0,144,24,120,c,10,ry=12)
            if k=='fruitToast':
                for i in (-1,0,1):b(i*44,-49,0,42,33,65,RED if i else SUN)
        elif k=='shrimpSkewer':
            for i in (-1,1):
                a.rod((-98,-23,39*i),(98,-23,39*i),8,OAK)
                for j,c in enumerate([RED,SUN,ORANGE,LIME]):b(47*j-70,-24,39*i,52,64,57,c)
        else:
            with a.at(-8,-31,0,s=.7):fish(a,'blue')
            a.drum(51,-15,63,56,23,56,SUN,7)

DISHES='tomatoSoup carrotSoup stewedApple fruitSalad orangeJuice tomatoPizza fishSandwich fruitToast shrimpSkewer grilledFish'.split()
def render():
    for k in FOOD:
        a=Scene()
        with a.at(128,126,0,rx=-9,ry=-9,rz=24 if k in ('carrot','pineapple','lemon','corn') else -6,s=.97):
            fruit(a,k)
        a.save('food-'+k)
    for k in FISH:
        a=Scene()
        with a.at(119,128,0,rx=-4,ry=-13):fish(a,k)
        a.save('fish-'+k)
    for k in DISHES:
        a=Scene()
        dish(a,k)
        a.save('dish-'+k)
