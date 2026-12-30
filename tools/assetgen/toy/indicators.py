"""Shared, high-contrast toy icons, also used on the claw cabinet."""
from studio import *


def pointing_glove():
    a = Scene(192, 224)
    # The index is beside the thumb. The three curled knuckles step down
    # toward the little finger, leaving one unmistakable pointing tip.
    fingers = [(61, 30, 113, 39), (99, 89, 119, 36), (133, 100, 124, 34), (162, 116, 139, 30)]
    for edge, z, color in [(13, -19, NAVY), (0, 0, 'f8fcff')]:
        for x, top, bottom, width in fingers:
            a.rod((x, top, z), (x, bottom, z), width + edge, color)
        a.box(109, 142, z, 132 + edge, 90 + edge, 39 + edge, color, 38)
        a.rod((28, 114, z), (79, 160, z), 36 + edge, color)
    a.box(107, 137, 2, 127, 86, 37, 'f8fcff', (29, 14, 12))
    for x, y in [(81, 76), (116, 85), (147, 98)]:
        a.rod((x, y, 19), (x, y + 28, 21), 6, '44658b')
    a.rod((42, 127, 19), (56, 140, 23), 6, '57789c')
    a.box(111, 193, 8, 128, 50, 44, NAVY, 20)
    a.box(111, 193, 21, 115, 37, 40, TEAL, 14)
    a.box(111, 188, 28, 109, 23, 30, '43e3cc', 12)
    a.ball(144, 192, 43, 21, 21, 11, GOLD)
    a.save('help-hand', 3, 15)


def reward_star():
    a = Scene(144, 144)
    star(a, 72, 72, 0, 65)
    a.save('star', 3, 12)


if __name__ == '__main__':
    compile_renderer()
    reward_star()
    pointing_glove()
