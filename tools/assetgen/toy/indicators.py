"""Shared, high-contrast toy icons, also used on the claw cabinet."""
from studio import *
from fruit import surface


def gold_star(a, x, y, z, radius, color='ffca20'):
    # Round each point and valley before lofting a single continuous face.
    angles = np.arange(10) * pi / 5 - pi / 2
    corners = np.column_stack((np.cos(angles), np.sin(angles))) * np.tile([1.16, .575], 5)[:, None]
    u = np.linspace(0, 1, 11)[:, None]
    arcs = []
    for i, p in enumerate(corners):
        trim = .24 if i % 2 == 0 else .14
        left = p + trim * (corners[i - 1] - p)
        right = p + trim * (corners[(i + 1) % 10] - p)
        arcs.append((1 - u)**2 * left + 2 * u * (1 - u) * p + u**2 * right)
    line = np.vstack([*arcs, arcs[0][0]])
    length = np.linalg.norm(line, axis=1)
    with a.at(x, y + .09 * radius, z, s=radius):
        # The inner rings become circular for a soft highlight at the centre.
        def layer(size, depth, lift, shade):
            t = np.linspace(0, pi / 2 - .0001, 28)[:, None]
            r = size * np.cos(t) * (1 + np.sin(t)**2 * (.63 / length - 1))
            surface(a, np.stack((r * line[:, 0], r * line[:, 1],
                    np.broadcast_to(lift + depth * np.sin(t), r.shape)), axis=-1), shade)
        layer(1, .22, 0, 'f18a0b' if color == 'ffca20' else 'a6d9ed')
        layer(.918, .29, .082, color)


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
    gold_star(a, 72, 72, 0, 65)
    a.save('star', 3, 12)


if __name__ == '__main__':
    compile_renderer()
    reward_star()
    pointing_glove()
