"""Render original passenger sheets. Run with Python 3 and rsvg-convert.

Each sheet contains eight walking poses, an idle frame, then two waving
portraits. Keep this order in sync with PreloadScene and Person.
"""
from math import pi, sin
from pathlib import Path
import subprocess

from train_side_art import gradient

OUT = Path(__file__).resolve().parents[2] / 'public/assets/train'
# hair highlight, hair base, coat, coat hem, skin, accessory
CAST = {
    'dad': ('815049', '39273a', '48c4dd', '2460a9', 'ffdab0', 'scarf'),
    'mom': ('ad5642', '6a2e39', 'ff9796', 'dd436b', 'ffd4ac', 'bow'),
    'grandma': ('faedda', 'a190ac', 'bf9afd', '7852ac', 'ffcc9b', 'bun'),
    'grandpa': ('e8e5d8', '768293', '5ad4ad', '167774', 'f2b288', 'moustache'),
    'kid': ('714236', '341c2a', 'ffe073', 'ff8c26', 'ffd6ae', 'cap'),
    'uncle': ('51323c', '241a29', '40b9be', '105874', 'bc7a54', 'beanie'),
    'aunt': ('995035', '542434', 'ff9897', 'df416c', 'dfa070', 'pigtails'),
    'teacher': ('644464', '2d203a', 'b0a5ff', '704ab8', 'ffe0bd', 'glasses'),
    'doctor': ('643d35', '332537', 'ffffff', 'b4dbef', 'e2a375', 'doctor'),
    'firefighter': ('824237', '392638', 'ff7960', 'bf243f', 'ffca98', 'helmet'),
    'police': ('5a3d36', '2b1820', '629de1', '29457b', 'd3956a', 'uniform'),
    'chef': ('a55b39', '522f32', 'fffefd', 'd1dce7', 'ffd8b3', 'chef'),
}


def face(style, skin, waving):
    long = style in ('bow', 'pigtails', 'glasses', 'doctor')
    back = '<rect x="-30" y="-29" width="60" height="71" rx="26" fill="url(#hair)"/>' if long else ''
    if style == 'bun':
        back += '<circle cx="7" cy="-25" r="16" fill="url(#hair)"/><path d="M-6-28l23 1" stroke="#af77dc" stroke-width="5"/>'
    if style == 'pigtails':
        for side in (-1, 1):
            back += f'<ellipse cx="{side*29}" cy="9" rx="11" ry="17" fill="url(#hair)"/><circle cx="{side*27}" cy="-2" r="5" fill="#ffc544"/>'

    features = ''
    for side in (-1, 1):
        eye = ('<path d="M7 4q5-8 10 0" stroke="#392136" stroke-width="3" fill="none" stroke-linecap="round"/>'
               if waving else '<ellipse cx="12" cy="3" rx="3.6" ry="5" fill="#342032"/><circle cx="11" cy="1" r="1.5" fill="white"/>')
        features += f"""<g transform="scale({side} 1)">
          <ellipse cx="18" cy="11" rx="6" ry="3.6" fill="#ff6675" opacity=".47"/>
          <path d="M8-6q4-3 8-1" fill="none" stroke="#693a3c" stroke-width="2.1" stroke-linecap="round"/>
          {eye}
        </g>"""
    if style in ('bun', 'glasses', 'moustache'):
        features += """<g stroke="#483148" stroke-width="2.4" fill="none">
          <circle cx="-12" cy="4" r="10"/><circle cx="12" cy="4" r="10"/><path d="M-2 4h4"/>
        </g>"""
    if style == 'moustache':
        features += '<path d="M0 12Q-5 6-15 17Q-7 21 0 16Q7 21 15 17Q5 6 0 12" fill="#fff5e1"/>'
    else:
        features += '<path d="M-5 12Q0 19 5 12" fill="none" stroke="#883544" stroke-width="2.5" stroke-linecap="round"/>'

    bangs = ('M-29 2Q-34-29-4-30Q31-32 29 6Q15-1 7-16Q1-5-14-6L-9-12Q-14-7-23-6L-25 4Z'
             if long else 'M-29 5Q-35-29-10-27Q-2-36 16-25L23-28Q33-19 28 5L19-10Q8-6-7-13L-2-7Q-14-6-21-12Z')
    hat = {
        'bow': '<path d="M13-22Q-7-39-4-16Q-2-9 13-19Q30-5 29-25Q27-34 13-22" fill="#ff607d"/><circle cx="13" cy="-21" r="5" fill="#ffdf71"/>',
        'cap': '<path d="M-29-13Q-26-39-1-39Q24-38 30-13" fill="url(#coat)"/><rect x="-39" y="-18" width="65" height="8" rx="4" fill="#e04848"/><circle cy="-39" r="4" fill="#e04848"/>',
        'beanie': '<path d="M-29-12Q-30-36 0-36T29-12" fill="#fc7343"/><rect x="-32" y="-20" width="64" height="12" rx="6" fill="#ffae43"/><circle cy="-36" r="7" fill="#ffb440"/>',
        'helmet': '<path d="M-30-12Q-31-39 0-39T30-12" fill="url(#coat)"/><rect x="-36" y="-19" width="72" height="9" rx="4" fill="#cb2539"/><path d="M-8-31H8V-19L0-13-8-19Z" fill="#ffe67a"/>',
        'uniform': '<path d="M-28-14Q-39-25-27-31L0-40 27-31Q39-25 28-14" fill="#28447c"/><rect x="-30" y="-20" width="60" height="9" rx="4" fill="#152441"/><circle cy="-28" r="7" fill="#ffcf5c"/>',
        'chef': '<path d="M-22-12V-22C-42-23-32-46-16-35Q0-51 15-35C34-43 39-21 22-22V-12Z" fill="#fffefa" stroke="#c7d4e1" stroke-width="2"/><path d="M-20-17h40" stroke="#ef5858" stroke-width="4"/>',
        'doctor': '<rect x="-27" y="-25" width="54" height="12" rx="6" fill="#f3fafa"/><circle cx="6" cy="-20" r="10" fill="#77cdd3"/><circle cx="6" cy="-20" r="5" fill="white"/>',
    }.get(style, '')
    return f"""
      {back}
      <ellipse rx="30" ry="28" cy="-3" fill="url(#hair)"/>
      <g fill="{skin}"><circle cx="-26" cy="6" r="6"/><circle cx="26" cy="6" r="6"/></g>
      <rect x="-26" y="-21" width="52" height="47" rx="22" fill="url(#skin)"/>
      <path d="{bangs}" fill="url(#hair)"/>
      <path d="M-20-16q4-7 14-7" stroke="#fff" stroke-width="3.4" opacity=".17" fill="none" stroke-linecap="round"/>
      {features}{hat}"""


def pose(style, skin, frame):
    portrait = frame >= 9
    wave = frame == 10
    phase = frame * pi / 4
    stride = sin(phase) if frame < 8 else 0
    bob = 2 * stride**2
    legs, arms = '', []
    for side in (-1, 1):
        lift = max(0, side * sin(phase + pi / 2)) * 5 if frame < 8 else 0
        x, y = side * (9 + 10 * stride), 115 - lift
        legs += f"""<path d="M{side*8} 94L{x:.2f} {y:.2f}" stroke="#344160" stroke-width="11" stroke-linecap="round"/>
        <rect x="{x-10:.2f}" y="{y-3:.2f}" width="17" height="11" rx="5" fill="#482937"/>
        <rect x="{x-10:.2f}" y="{y+5:.2f}" width="17" height="4" rx="2" fill="#ffefcd"/>"""
        angle = (side * (142 if wave else 112)) if portrait else side * 13 + 29 * stride
        arms.append(f"""<g transform="translate({side*16} 75) rotate({-angle:.2f})">
          <circle cy="20" r="6.5" fill="{skin}"/>
          <rect x="-6" y="-5" width="12" height="22" rx="6" fill="url(#coat)"/>
          <rect x="-6" y="11" width="12" height="4" rx="2" fill="#fff4dd"/>
        </g>""")
    trim = {
        'doctor': '<path d="M3 88h12m-6-6v12" stroke="#f34555" stroke-width="4"/>',
        'helmet': '<path d="M-18 92H18" stroke="#fff26d" stroke-width="5"/>',
        'scarf': '<path d="M-13 73l27 1-6 17" fill="none" stroke="#ffb737" stroke-linecap="round" stroke-width="7"/>',
        'chef': '<path d="M-13 72L0 81 13 72M0 81l-6 9" stroke="#eb494a" stroke-width="5" fill="none"/>',
    }.get(style, '<circle cy="83" r="2.6" fill="#fff1a3"/><circle cy="92" r="2.6" fill="#fff1a3"/>')
    transform = 'translate(48 1) scale(1.26)' if portrait else 'translate(48 0)'
    return f"""<g transform="{transform}">
      {legs}
      <g transform="translate(0 {-bob:.2f})">
        {arms[0]}
        <rect x="-19" y="66" width="38" height="36" rx="12" fill="url(#coat)"/>
        <path d="M-13 69L0 80 13 69" fill="#fff2d9"/>{trim}
        {arms[1]}
        <g transform="translate({0 if portrait else -3} 46) rotate({stride*3:.2f})">{face(style, skin, wave)}</g>
      </g>
    </g>"""


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, (light, dark, shirt, hem, skin, style) in CAST.items():
        skin = '#' + skin
        defs = (gradient('coat', '#' + shirt, '#' + hem)
                + gradient('skin', '#e89b72', skin, skin, skin)
                + gradient('hair', '#' + light, '#' + dark, '#' + dark))
        frames = ''.join(
            f'<g transform="translate({i % 4 * 96} {i // 4 * 128})" clip-path="url(#clip)">{pose(style, skin, i)}</g>'
            for i in range(11)
        )
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384">
        <defs>{defs}<clipPath id="clip"><rect width="96" height="128"/></clipPath></defs>{frames}</svg>"""
        subprocess.run(['rsvg-convert', '-o', str(OUT / f'{key}.png')], input=svg.encode(), check=True)


if __name__ == '__main__':
    run()
