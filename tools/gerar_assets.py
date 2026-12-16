#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 105 (só PIL).

Cena: dashboard escuro índigo de vidro com o mapa de nós da rede
(você → roteador → DNS → servidor), pílulas das etapas e números
grandes — espelho da interface real. No GIF, o pacote de luz viaja
de nó em nó acendendo as pílulas. Determinístico.
"""
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(RAIZ, "assets")
W, H = 960, 540

SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"

FUNDO = (16, 16, 43)
VIDRO = (34, 34, 78)
BORDA = (99, 102, 241)
NEON = (56, 189, 248)
CIANO = (34, 211, 238)
TEXTO = (224, 231, 255)
SUAVE = (147, 164, 216)

NOS = [("você", "seu aparelho", 150, 300), ("roteador", "a porta de casa", 420, 238),
       ("DNS", "lista telefônica", 660, 222), ("servidor", "www.exemplo.com.br", 825, 292)]
PILULAS = ["1. endereço", "2. DNS", "3. TCP", "4. TLS", "5. HTTP", "6. resposta"]


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def fundo(d):
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(13 + 10 * t), int(13 + 8 * t), int(36 + 18 * t)))
    d.ellipse([620, -260, 1160, 200], fill=(36, 32, 92))
    d.ellipse([-220, 330, 320, 760], fill=(12, 42, 77))


def cena(ativo=3, pacote=None):
    img = Image.new("RGB", (W, H), FUNDO)
    d = ImageDraw.Draw(img, "RGBA")
    fundo(d)
    d.rounded_rectangle([28, 24, 80, 76], radius=15, fill=(30, 27, 75),
                        outline=NEON, width=2)
    d.text((54, 50), "105", font=fonte(SANS_B, 17), fill=NEON, anchor="mm")
    d.text((96, 38), "ARA 105 · Como a Internet Funciona", font=fonte(SANS_B, 25),
           fill=TEXTO)
    d.text((96, 68), "DNS, HTTP e redes explicados sem jargão", font=fonte(SANS, 15),
           fill=SUAVE)
    d.rounded_rectangle([700, 34, 932, 66], radius=16, fill=(56, 189, 248, 28),
                        outline=NEON)
    d.text((816, 50), "simulação local · 127.0.0.1:1050", font=fonte(SANS, 12.5),
           fill=(186, 230, 253), anchor="mm")

    d.rounded_rectangle([28, 96, 932, 392], radius=22, fill=VIDRO + (165,),
                        outline=BORDA + (110,), width=1)
    d.text((52, 118), "O mapa da viagem", font=fonte(SANS_B, 16), fill=(199, 210, 254))
    pontos = [(x, y) for _, _, x, y in NOS]
    for i in range(len(pontos) - 1):
        d.line([pontos[i], pontos[i + 1]], fill=NEON + (90,), width=3)
    d.line([pontos[0], (480, 372), pontos[3]], fill=NEON + (60,), width=3)
    for i, (nome, mini, x, y) in enumerate(NOS):
        aceso = i == ativo
        r = 46 if i in (0, 3) else 41
        if aceso:
            d.ellipse([x - r - 9, y - r - 9, x + r + 9, y + r + 9],
                      fill=NEON + (45,))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(12, 42, 77) if aceso else (26, 26, 64),
                  outline=NEON if aceso else BORDA, width=4 if aceso else 2)
        d.text((x, y - 8), nome, font=fonte(SANS_B, 16), fill=TEXTO, anchor="mm")
        d.text((x, y + 13), mini, font=fonte(SANS, 10.5), fill=SUAVE, anchor="mm")
    if pacote:
        x, y = pacote
        d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=NEON + (70,))
        d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(224, 242, 254))

    x = 28
    for i, rotulo in enumerate(PILULAS):
        largura = 26 + len(rotulo) * 8.2
        if i == ativo + 2 or (ativo == 3 and i == 5):
            d.rounded_rectangle([x, 412, x + largura, 446], radius=17, fill=NEON)
            cor = (4, 18, 31)
        else:
            d.rounded_rectangle([x, 412, x + largura, 446], radius=17,
                                fill=(255, 255, 255, 14), outline=BORDA + (120,))
            cor = (165, 180, 252)
        d.text((x + largura / 2, 429), rotulo, font=fonte(SANS_B if cor[0] == 4 else SANS, 13),
               fill=cor, anchor="mm")
        x += largura + 10

    numeros = [("269 ms", "total simulado"), ("14", "etapas da viagem"),
               ("95.129.145.45", "IP de maquete"), ("17.709", "bytes de página")]
    for i, (valor, rotulo) in enumerate(numeros):
        x0 = 28 + i * 228
        d.rounded_rectangle([x0, 462, x0 + 212, 522], radius=18, fill=VIDRO + (150,),
                            outline=BORDA + (90,))
        d.text((x0 + 18, 482), valor, font=fonte(SANS_B, 24), fill=NEON)
        d.text((x0 + 18, 506), rotulo, font=fonte(SANS, 11.5), fill=SUAVE)
    return img


def main():
    os.makedirs(ASSETS, exist_ok=True)
    cena(ativo=3, pacote=(825, 292)).save(os.path.join(ASSETS, "print.png"))
    quadros = []
    pontos = [(x, y) for _, _, x, y in NOS]
    for trecho in range(3):
        x0, y0 = pontos[trecho]
        x1, y1 = pontos[trecho + 1]
        for passo in range(5):
            t = passo / 5
            quadros.append(cena(ativo=trecho + (1 if passo == 4 else 0),
                                pacote=(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)))
    quadros.append(cena(ativo=3, pacote=pontos[3]))
    quadros.append(cena(ativo=3, pacote=pontos[3]))
    quadros[0].save(os.path.join(ASSETS, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=180, loop=0)
    print(f"print.png e demo.gif ({len(quadros)} quadros) em {ASSETS}")


if __name__ == "__main__":
    main()
