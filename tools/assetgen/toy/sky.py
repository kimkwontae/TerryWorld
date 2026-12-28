"""Props for the gondola window and the last lap on the carousel."""
from studio import *
from friends import animal


def render():
    for i, color in enumerate((RED, BLUE, GOLD, TEAL, PURPLE)):
        a = Scene(184, 248)
        a.path([(92, 168, 0), (107, 194, 0), (86, 219, 0), (92, 237, 0)], 4, WHITE)
        a.ball(92, 168, 0, 23, 16, 23, color, t=.46)
        a.ball(92, 86, 0, 149, 161, 149, color, t=-.2)
        a.ball(55, 49, 55, 23, 42, 15, WHITE, rz=33)
        a.ball(44, 80, 58, 10, 10, 9, MILK)
        star(a, 104, 98, 73, 25)
        a.save('sky-pop-'+str(i), radius=9)
    for j, (name, color) in enumerate([('rabbit', RED), ('panda', BLUE), ('bear', PURPLE)]):
        for wave in (0, 1):
            a = Scene(320, 532)
            with a.at(160, 0, 0):
                for side in (-1, 1):
                    a.rod((95*side, 184, -30), (64*side, 462, -30), 9, GOLD)
                for i in range(10):
                    t = i*pi/5
                    a.ball(80*sin(t), 124, 80*cos(t), 105, 227, 105, color if i%2 else WHITE, t=-.34)
                a.drum(0, 226, 0, 145, 31, 145, GOLD, 12)
                a.drum(0, 249, 0, 114, 24, 114, color, 10)
                star(a, 0, 124, 136, 45)
                with a.at(0, 260-wave*9, 0, s=.96):animal(a, name, wave=wave)
                a.box(0, 462, 70, 173, 99, 70, TAN, 23, t=-.13)
                a.box(0, 427, 70, 204, 30, 88, color, 12)
                for x in (-56, 56):a.box(x, 472, 106, 12, 64, 9, OAK, 4)
                star(a, 0, 465, 113, 31)
            a.save('sky-'+name+'-'+str(wave), radius=12)
    a = Scene(252, 180)
    for i in range(4):
        a.ball(117+10*i, 66+i*24, i*10, 211-22*i, 52, 28, WHITE if i%2==0 else 'd3f4ff', rz=31-12*i)
    a.ball(190, 119, 44, 94, 94, 38, GOLD)
    a.ball(190, 119, 64, 71, 71, 28, TEAL)
    star(a, 190, 119, 85, 28)
    a.save('pony-wing', radius=10)
