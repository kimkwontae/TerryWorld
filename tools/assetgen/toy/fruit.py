"""Continuous fruit surfaces in the same model space as the other toys."""
from studio import *

FRUITS = 'apple peach orange tomato lemon banana pineapple strawberry grapes watermelon'.split()

def leaf(a,x,y,z,tilt,length=66,c=GREEN):
    with a.at(x,y,z,rz=tilt,s=length/66):
        a.ball(0,-31,0,37,66,15,c,t=-.18)
        a.rod((0,0,6),(0,-41,7),2.8,'9edf58')

def surface(a,points,c):
    # Central differences preserve smooth highlights across the closing seam.
    u,v=np.gradient(points,axis=(0,1))
    v[:,0]=v[:,-1]=(points[:,1]-points[:,-2])*.5
    n=np.cross(v,u)
    n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)
    coords=a.origin+points@a.rot.T*a.scale
    grid=np.concatenate((coords,n@a.rot.T),axis=-1)
    a.surfaces.append((grid,c))

def banana(a):
    # Sweep a tapered oval along a single arc, including rounded tips.
    t,q=np.mgrid[-1:1:85j,0:2*pi:65j]
    theta=t*1.23
    r=35*np.maximum(.00001,1-np.abs(t)**2.6)**.42
    radial=104+r*np.cos(q)
    points=np.stack([radial*np.sin(theta),radial*np.cos(theta)-65,r*np.sin(q)],axis=-1)
    surface(a,points,'ffcf29')
    a.rod((-94,-24,0),(-106,-56,0),19,'bad64d')
    a.drum(-106,-58,0,21,11,20,COCOA,4,rz=-19)
    a.ball(97,-29,0,16,15,17,COCOA)

def melon(a):
    # Flat top, convex cut face, two narrow bands of rind.
    for width,height,z,c in [(111,122,0,'259963'),(103,109,4,'c6ed86'),(96,98,9,'ff4557')]:
        t,q=np.mgrid[-pi/2+.0001:pi/2-.0001:65j,0:2*pi:97j]
        x=width*np.sin(t)
        depth=np.cos(t)**.26
        y=-45+height*np.cos(t)*((1+np.cos(q))*.5)**2
        front=z+depth*29*np.sign(np.sin(q))*np.abs(np.sin(q))**.24
        surface(a,np.stack([x,y,front],axis=-1),c)
    for j in range(-2,3):
        a.ball(j*34,-1-abs(j)*9,37,10,18,7,INK,rz=-j*19,t=.32)

def lemon(a):
    # A single surface from stem to blossom. Round the little knobs at both ends.
    t,q=np.mgrid[-pi/2+.0001:pi/2-.0001:121j,0:2*pi:73j]
    u=np.sin(t)
    x=94*u+17*u**43*(2-u**42)
    r=73*np.cos(t)*(1-.09*u*u)
    surface(a,np.stack([x,r*np.cos(q),r*np.sin(q)],axis=-1),'ffdb1d')
    a.rod((-94,-9,0),(-110,-40,1),10,'699832')
    with a.at(-108,-38,3,rz=23):
        a.ball(0,-40,0,46,91,19,'49bc58',t=.31)
        a.path([(0,-5,6),(0,-23,10),(0,-41,10),(0,-62,7)],3.6,'a1e659')

def crown_leaf(a,x,y,z,spread,height,width,c):
    # An arched blade with a soft fold and a tapered tip.
    t,q=np.mgrid[.0001:.9999:33j,0:2*pi:33j]
    r=np.sin(pi*t)**.62*(1.25-.58*t)
    side=width*r*np.cos(q)
    points=np.stack([x+spread*t**1.5+side,
                     y-height*t*(1.45-.45*t),
                     z+9*r*np.sin(q)+.02*side**2],axis=-1)
    surface(a,points,c)

def pineapple(a):
    # Two crossing spirals form shallow grooves in one continuous golden rind.
    t,q=np.mgrid[-pi/2+.0001:pi/2-.0001:177j,0:2*pi:217j]
    lat,lon=9*t,9*q
    grooves=sum(np.exp(-4*(1+np.cos(lat+sign*lon))) for sign in (-1,1))
    r=(72-3.4*grooves)*np.cos(t)**.69*(1+.055*np.sin(t))
    surface(a,np.stack([r*np.sin(q),36+82*np.sin(t),r*np.cos(q)],axis=-1),'ffb729')
    for row in range(-3,4):
        angle=row*pi/9
        radial=72*cos(angle)**.69*(1+.055*sin(angle))
        for i in range(9):
            with a.at(0,36+82*sin(angle),0,ry=i*40+20*(row%2)):
                a.ball(0,0,radial-1,12*cos(angle)**.69,8,4,'ed811c',rx=-angle*44,t=.36)
    crown_leaf(a,0,-25,-19,0,98,21,'389f56')
    for sign in (-1,1):
        crown_leaf(a,sign*6,-25,-6,sign*44,84,19,'69c837')
        crown_leaf(a,sign*10,-25,8,sign*61,49,20,'239952')
        crown_leaf(a,sign*4,-24,20,sign*29,54,17,'57bd39')
    crown_leaf(a,0,-23,31,0,39,15,'8ed547')

def orchard(a,k):
    c=dict(apple='ef303e',peach='ff9582',orange='ff901a',tomato='ff4838',
           strawberry='ed2946')[k]
    w,h,y0,taper={
        'apple':(94,85,18,-.14),'peach':(92,86,17,-.05),'orange':(92,89,17,0),
        'tomato':(99,78,18,0),
        'strawberry':(83,89,17,-.32)
    }[k]
    t,q=np.mgrid[-pi/2+.0001:pi/2-.0001:75j,0:2*pi:97j]
    r=np.cos(t)**(.78 if k=='apple' else 1)
    y=y0+h*np.sin(t)
    if k in ('apple','peach','tomato'):
        y+=np.exp(-10*r*r)*np.where(t<0,24,-6)
        if k=='apple':r*=1+.018*np.cos(5*q)*np.sin(t)**2
        if k=='peach':r*=1-.055*np.exp(-24*np.cos(q)**2)*np.maximum(0,-np.sin(t))
    x=r*w*(1+taper*np.sin(t))*np.cos(q)
    z=r*w*(1+taper*np.sin(t))*np.sin(q)
    surface(a,np.stack([x,y,z],axis=-1)[:,::-1],c)
    if k=='strawberry':
        for row in range(5):
            angle=-.69+row*.42
            radial=w*cos(angle)*(1+taper*sin(angle))
            for i in range(12):
                with a.at(0,y0+h*sin(angle),0,ry=30*i+15*(row%2)):
                    a.ball(0,0,radial,6,12,6,'ffdb77',rx=-angle*52-12)
        for i in range(-2,3):
            with a.at(0,-66,0,ry=i*72):
                a.ball(0,4,34,35,16,77,GREEN,rx=-16,t=.06)
        a.rod((0,-61,0),(11,-87,0),13,LEAF)
    elif k=='tomato':
        for i in range(6):
            with a.at(0,-57,0,ry=60*i):a.ball(0,0,34,31,17,78,LEAF,rx=-11)
        a.rod((0,-53,0),(10,-89,0),13,GREEN)
    else:
        a.rod((0,-42,0),(9,-90,0),12,COCOA if k!='orange' else LEAF)
        leaf(a,6,-78,1,72,71 if k!='peach' else 55)
        if k=='peach':leaf(a,0,-64,0,-62,80,LEAF)

def draw(a,k):
    if k=='banana':banana(a)
    elif k=='lemon':lemon(a)
    elif k=='pineapple':pineapple(a)
    elif k=='watermelon':melon(a)
    elif k=='grapes':
        a.rod((0,-42,0),(13,-98,0),12,COCOA)
        leaf(a,6,-75,0,75,74)
        leaf(a,4,-73,0,-65,57,LEAF)
        for row in range(4):
            for i in range(4-row):
                a.ball((i-(3-row)*.5)*45,-38+row*41,6+(-1)**i*9,61,62,62,
                       '9253dc' if (i+row)%3 else 'ab74e7')
    else:orchard(a,k)
