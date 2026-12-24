"""Shared paths for the garden diorama and the walking sprites."""
import json
from studio import *
from scenery import flower

# Begin on the approach to the central fountain, walk towards the right,
# and return through the castle square. Mirror the bends on the west side.
EAST = {
    'park': [(640,649),(766,568),(867,513),(990,470),(1043,363),(1001,275),
             (915,249),(822,267),(786,342),(766,434),(640,492)],
    'town': [(640,662),(821,610),(915,450),(1050,429),(1103,385),(1054,340),
             (931,307),(865,178),(795,190),(774,308),(726,362),(640,366)],
}

def promenade(zone):
    east=EAST[zone]
    points=np.array(east+[(1280-x,y) for x,y in east[-2:0:-1]])
    # Catmull-Rom interpolates the control points at each junction.
    path=[]
    for i,p in enumerate(points):
        a,b,c=points[(np.array([-1,1,2])+i)%len(points)]
        for t in np.arange(16)/16:
            path.append(p+.5*t*(b-a+t*(2*a-5*p+4*b-c+t*(3*(p-b)+c-a))))
    return np.round(path,2)

def paths():
    routes={zone:promenade(zone) for zone in EAST}
    (ROOT/'src/data/paradePaths.json').write_text(json.dumps(
        {zone:route.tolist() for zone,route in routes.items()},separators=(',',':'))+'\n')
    return routes

def avenue(a,path,town):
    # Flat ribbons keep the ground level around tight bends. Widen the
    # foreground and use one continuous stone border instead of lane lines.
    tangent=np.roll(path,-1,axis=0)-np.roll(path,1,axis=0)
    normal=tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    for extra,z,color in [(7,-955,'6cc079'),(5,-950,'fff3c7'),(0,-946,'ffcfad' if town else 'ffdb9d')]:
        grid=[]
        for (x,y),(nx,ny) in zip(path,normal):
            width=17+y*.027+extra
            grid.append([(x+256+k*nx*width,y+120+k*ny*width,z,0,0,1) for k in [-1,1]])
        a.surfaces.append((np.array(grid+[grid[0]]),color))

def fountain(a,x,y,scale=1):
    with a.at(x,y,-530,rx=-27,s=scale):
        for h,w,col in [(4,154,'72c776'),(-4,149,WHITE),(-11,131,TEAL),(-13,124,'60dcff')]:
            a.drum(0,h,0,w,12,w*.86,col,5)
        a.drum(0,-23,0,19,33,19,WHITE)
        a.drum(0,-37,0,70,16,66,MILK,5,t=-.25)
        a.drum(0,-43,0,64,7,60,SKY)
        for i in range(8):
            with a.at(ry=i*45):
                a.path([(0,-46,16),(0,-51,33),(0,-46,41),(0,-16,49)],5,'87ecff')
                a.ball(0,-16,49,15,9,14,WHITE)
        a.drum(0,-52,0,8,26,8,BLUE)
        star(a,0,-70,0,20)

def lake(a):
    with a.at(833,643,-680):
        for x,y,w,h in [(0,0,242,111),(78,-23,116,85),(-71,12,139,91)]:
            for i,col in enumerate(['71c470',MILK,'32bbcd','64dff4']):
                a.ball(x,y,i*10,w-i*9,h-i*8,12,col)
        for x,y in [(-74,8),(17,15),(84,-30),(-5,-20)]:
            a.ball(x,y,41,45,4,5,'adf9ff')
        for x,y in [(-58,25),(62,-13),(74,-3)]:
            a.ball(x,y,50,28,13,4,TEAL)
            with a.at(x,y-4,59,s=.6,rx=-38):flower(a,ROSE)
        with a.at(-14,14,95,rx=-11,ry=-12,s=.76):
            a.drum(0,0,0,72,20,42,RED,4,t=-.33)
            a.drum(0,-9,0,82,8,47,WHITE,3)
            a.rod((0,-8,0),(0,-87,0),5,TAN)
            for sign,col in [(-1,GOLD),(1,WHITE)]:
                a.box(sign*18,-41,0,25,49,6,col,2,t=-.84)
            a.box(13,-83,0,26,12,7,ROSE,3)
