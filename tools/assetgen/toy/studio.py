"""Primitives shared by the toy sets, actors and props. Dimensions are full extents."""
from contextlib import contextmanager
from pathlib import Path
from math import sin, cos, pi, radians
import os, subprocess
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'public/assets/toy'
OUT.mkdir(exist_ok=True, parents=True)
EXE = Path(__file__).with_name('__pycache__') / 'render'
WHITE='fff9ed'; MILK='ffedc5'; GOLD='ffbb32'; SUN='ffdf59'; ORANGE='ff872f'
RED='ed4551'; ROSE='ff7790'; PINK='ffb4c6'; SKY='97dffa'; BLUE='438fe9'
TEAL='14acac'; MINT='76e0bd'; GREEN='58be72'; LIME='afe166'; LEAF='248c69'
LILAC='b69af8'; PURPLE='8566db'; NAVY='294465'; INK='322437'; BLACK='393445'
OAK='bd7240'; COCOA='773f33'; TAN='ebaa66'; CREAM='ffe2a2'; BLUSH='ff9190'
I=np.eye(3)
def rotation(x=0,y=0,z=0):
    a,b,c=map(radians,(x,y,z))
    return np.array([[1,0,0],[0,cos(a),-sin(a)],[0,sin(a),cos(a)]]) @ np.array([[cos(b),0,sin(b)],[0,1,0],[-sin(b),0,cos(b)]]) @ np.array([[cos(c),-sin(c),0],[sin(c),cos(c),0],[0,0,1]])

class Scene:
    def __init__(self,w=256,h=256):
        self.w,self.h=w,h
        self.origin=np.zeros(3)
        self.rot=I
        self.scale=1
        self.parts=[]
        self.surfaces=[]
        self.stars=[]

    @contextmanager
    def at(self,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1):
        old=self.origin,self.rot,self.scale
        self.origin=self.origin+self.rot @ (np.array([x,y,z])*self.scale)
        self.rot=self.rot @ rotation(rx,ry,rz)
        self.scale*=s
        yield
        self.origin,self.rot,self.scale=old

    def shape(self,x,y,z,w,h,d,color,rounding,rx=0,ry=0,rz=0,t=0,axis=None):
        center=self.origin+self.rot @ (np.array([x,y,z])*self.scale)
        size=np.array([w,h,d])*.5*self.scale
        corners=np.minimum(size,np.array(rounding)*self.scale)
        basis=self.rot @ (axis if axis is not None else rotation(rx,ry,rz))
        self.parts.append((*center,*size,*corners,*bytes.fromhex(color),*basis.T.flatten(),t))

    def ball(self,x,y,z,w,h,d,c,**kw):
        self.shape(x,y,z,w,h,d,c,9999,**kw)

    def box(self,x,y,z,w,h,d,c,r=6,**kw):
        self.shape(x,y,z,w,h,d,c,r,**kw)

    def drum(self,x,y,z,w,h,d,c,r=3,**kw):
        self.shape(x,y,z,w,h,d,c,(9999,r,9999),**kw)

    def rod(self,start,end,width,c):
        a,b=np.array(start),np.array(end)
        length=np.linalg.norm(b-a)
        if length<.001:return
        y=(b-a)/length
        x=np.cross(y,[0,0,1] if abs(y[2])<.9 else [1,0,0])
        x/=np.linalg.norm(x)
        self.shape(*((a+b)/2),width,length+width,width,c,width/2,axis=np.array([x,y,np.cross(x,y)]).T)

    def path(self,points,w,c):
        for a,b in zip(points,points[1:]): self.rod(a,b,w,c)

    def model_parts(self):
        # A star uses 19 values: centre, radius, two RGB colours and three
        # local axes. All instances share the same mesh at runtime.
        return [[round(float(v),4) for v in part] for part in self.parts + self.stars]

    def image(self,aa=2,radius=25):
        head=f'{self.w} {self.h} {aa} {len(self.parts)} {radius} {len(self.surfaces)}\n'
        raw=head+'\n'.join(' '.join(f'{v:.5f}' for v in p) for p in self.parts)
        for grid,color in self.surfaces:
            raw+=f'\n{grid.shape[0]} {grid.shape[1]} '+' '.join(map(str,bytes.fromhex(color)))+'\n'
            raw+=' '.join(f'{v:.6f}' for v in grid.ravel())
        data=subprocess.run([str(EXE)],input=raw.encode(),stdout=subprocess.PIPE,check=True).stdout
        return Image.frombytes('RGBA',(self.w,self.h),data)

    def save(self,key,aa=2,radius=25):
        self.image(aa,radius).save(OUT/(key+'.webp'),quality=94,method=4)

def compile_renderer():
    EXE.parent.mkdir(exist_ok=True)
    subprocess.run([os.getenv('CXX','c++'),'-std=c++17','-O3','-ffast-math',str(Path(__file__).with_name('render.cpp')),'-o',str(EXE)],check=True)

def face(a,x,y,z,span=38,size=12,smile=True):
    for i in (-1,1):
        xx=x+i*span/2
        a.ball(xx,y,z,size,size*1.3,size*.7,INK)
        a.ball(xx-size*.15,y-size*.3,z+size*.31,size*.31,size*.31,2,WHITE)
        a.ball(x+i*span*.76,y+size*.85,z-size*.42,size*1.22,size*.62,3,BLUSH)
    if smile:
        a.path([(x+size*t*.7,y+size*(.7+.45*(1-t*t)),z+size*.37) for t in (-1,-.5,0,.5,1)],size*.28,COCOA)

def surface(a,points,c):
    # Central differences preserve smooth highlights across the closing seam.
    u,v=np.gradient(points,axis=(0,1))
    v[:,0]=v[:,-1]=(points[:,1]-points[:,-2])*.5
    n=np.cross(v,u)
    n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)
    coords=a.origin+points@a.rot.T*a.scale
    grid=np.concatenate((coords,n@a.rot.T),axis=-1)
    a.surfaces.append((grid,c))

def star_layers(samples, rings):
    # One rounded silhouette for the offline renderer and runtime mesh.
    angles = np.arange(10) * pi / 5 - pi / 2
    corners = np.column_stack((np.cos(angles), np.sin(angles))) * np.tile([1.16, .575], 5)[:, None]
    u = np.linspace(0, 1, samples)[:, None]
    arcs = []
    for i, p in enumerate(corners):
        trim = .24 if i % 2 == 0 else .14
        left = p + trim * (corners[i - 1] - p)
        right = p + trim * (corners[(i + 1) % 10] - p)
        arcs.append((1 - u)**2 * left + 2 * u * (1 - u) * p + u**2 * right)
    line = np.vstack([*arcs, arcs[0][0]])
    length = np.linalg.norm(line, axis=1)
    for size, depth, lift in [(1, .22, 0), (.918, .29, .082)]:
        t = np.linspace(0, pi / 2 - .0001, rings)[:, None]
        r = size * np.cos(t) * (1 + np.sin(t)**2 * (.63 / length - 1))
        yield np.stack((r * line[:, 0], r * line[:, 1],
                        np.broadcast_to(lift + depth * np.sin(t), r.shape)), axis=-1)


STAR_LAYERS = tuple(star_layers(8, 15))


def star(a, x, y, z, radius, color='ffca20'):
    if color in (SUN, GOLD, 'ffb54a'):
        color = 'ffca20'
    edge = {'ffca20': 'f18a0b', WHITE: 'a6d9ed', 'f7ffff': 'a6d9ed', ROSE: 'd53466'}.get(color, NAVY)
    with a.at(x, y + .09 * radius, z, s=radius):
        a.stars.append((*a.origin, a.scale, *bytes.fromhex(edge + color), *a.rot.T.flatten()))
        # Decorations on the far side of a car or cabin face away from the camera.
        for points, shade in zip(STAR_LAYERS, (edge, color)):
            surface(a, points, shade)
            surface(a, points[:, ::-1] * [1, 1, -1], shade)
