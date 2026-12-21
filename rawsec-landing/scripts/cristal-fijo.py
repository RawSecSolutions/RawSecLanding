"""Arma las imágenes fijas del cristal, con fondo transparente, a partir de cuatro capturas.

El 3D no tiene fondo transparente (el vidrio necesita un fondo que refractar), así que se saca dos
veces sobre dos fondos distintos y de la diferencia sale cuánto deja pasar cada píxel.

1. Con el sitio corriendo, abre en computador, con la pantalla al doble (2x):
     /?cristal=quieto&fondo=eef2ef   y   /?cristal=quieto&fondo=000000   en modo claro
     /?cristal=quieto&fondo=07110d   y   /?cristal=quieto&fondo=ffffff   en modo oscuro
   «quieto» dibuja el cristal sin movimiento ni red, y «fondo» le cambia el color de fondo.
2. En cada una, espera a que se vaya la pantalla de carga, deja la caja `.final-crystal` en
   460 × 540 px, oculta el grano (`body::after`) y guarda la captura de `.final-crystal` (sale de
   920 × 1080; el cristal se dibuja de frente sobre su caja) con estos nombres:
     light-eef2ef.png  light-000000.png  dark-07110d.png  dark-ffffff.png
3. Corre:  python3 scripts/cristal-fijo.py carpeta-con-las-capturas
   Deja en esa carpeta cristal-claro.webp, cristal-oscuro.webp (y sus -460.webp) y cristal-og.png,
   para copiar a public/img/.

Necesita Pillow y NumPy (pip install pillow numpy).
"""

import os
import sys

import numpy as np
from PIL import Image


def load(folder: str, name: str) -> np.ndarray:
    image = Image.open(os.path.join(folder, name)).convert('RGB')
    width, height = image.size
    top = (height - 1080) // 2
    return np.asarray(image.crop((0, top, width, top + 1080))).astype(np.float32) / 255


def rgb(hex_color: str) -> np.ndarray:
    return np.array([int(hex_color[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def unmix(over_page: np.ndarray, page: np.ndarray, over_other: np.ndarray, other: np.ndarray) -> Image.Image:
    """Color y transparencia de cada píxel, sabiendo cómo se ve sobre dos fondos."""
    weight = np.abs(page - other)
    alpha = np.clip(1 - ((over_page - over_other) / (page - other) * weight).sum(-1) / weight.sum(), 0, 1)
    color = np.clip((over_page - (1 - alpha[..., None]) * page) / np.maximum(alpha[..., None], 1e-4), 0, 1)
    alpha[alpha < 0.004] = 0
    return Image.fromarray((np.dstack([color, alpha]) * 255 + 0.5).astype(np.uint8), 'RGBA')


def main(folder: str) -> None:
    light = unmix(load(folder, 'light-eef2ef.png'), rgb('eef2ef'), load(folder, 'light-000000.png'), rgb('000000'))
    dark = unmix(load(folder, 'dark-07110d.png'), rgb('07110d'), load(folder, 'dark-ffffff.png'), rgb('ffffff'))
    for image, name in ((light, 'cristal-claro'), (dark, 'cristal-oscuro')):
        image.save(os.path.join(folder, f'{name}.webp'), 'WEBP', quality=84, method=6, alpha_quality=90)
        small = image.resize((460, 540), Image.LANCZOS)
        small.save(os.path.join(folder, f'{name}-460.webp'), 'WEBP', quality=84, method=6, alpha_quality=90)
    light.resize((400, 470), Image.LANCZOS).save(os.path.join(folder, 'cristal-og.png'))
    print('Listo en', folder)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
