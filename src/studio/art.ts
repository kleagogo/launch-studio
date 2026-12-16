export function illustrate(
  c: CanvasRenderingContext2D,
  id: number,
  brand: string,
  image: HTMLImageElement,
  accent: string,
  shadow: string,
  k: string,
  b: string,
) {
  const a = accent,
    T = Math.PI * 2;
  const loop = (n: number, fn: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      c.save();
      fn(i);
      c.restore();
    }
  };
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
    r: number | number[] = 0,
  ) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  function oval(
    x: number,
    y: number,
    r: number,
    h: number,
    color: string | CanvasGradient,
    line = 0,
    angle = 0,
  ) {
    c.beginPath();
    c.ellipse(x, y, r, h, angle, 0, T);
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function path(points: number[][], color: string | CanvasGradient, line = 0) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (line) {
      c.strokeStyle = color;
      c.lineWidth = line;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  const series = (n: number, f: (t: number) => number[]) =>
    Array.from({ length: n + 1 }, (_, i) => f(i / n));
  function text(
    s: string,
    y: number,
    size: number,
    color: string,
    font = "bold",
  ) {
    c.font = font + " " + size + "px Arial";
    c.fillStyle = color;
    c.textAlign = "center";
    c.fillText(s, 0, y, 860);
  }
  function pic(x = -500, y = -500, w = 1000, h = 1000, offset = 0) {
    const s = Math.max(w / image.width, h / image.height);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.drawImage(
      image,
      x + (w - image.width * s) / 2 + offset,
      y + (h - image.height * s) / 2,
      image.width * s,
      image.height * s,
    );
    c.restore();
  }
  function shine(x: number, y: number, r: number) {
    const g = c.createRadialGradient(x - r * 0.32, y - r * 0.38, 0, x, y, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.38, a);
    g.addColorStop(1, k);
    return g;
  }
  function card(i: number) {
    c.shadowColor = "#0004";
    c.shadowBlur = 22;
    c.shadowOffsetY = 16;
    box(-332, -208, 664, 416, [k, shadow, b, a][i], 24);
    c.shadowColor = "transparent";
    if (i === 3) {
      text(brand, 42, 146, k);
      oval(-277, -152, 14, 14, k);
      box(215, 142, 72, 8, k);
    }
  }
  switch (id) {
    case 0:
      loop(4, (i) => {
        c.translate((i - 1.5) * 55, (i - 1.5) * 112);
        c.rotate(-0.43 + i * 0.09);
        card(i);
      });
      break;
    case 1:
      loop(22, (i) =>
        oval(
          0,
          0,
          45 + i * 20,
          45 + i * 20,
          i === 15 ? a : k,
          i === 15 ? 28 : 3,
        ),
      );
      oval(0, 0, 30, 30, a);
      break;
    case 2:
      box(-406, -480, 812, 960, k);
      pic(-363, -438, 726, 820);
      break;
    case 3:
      loop(144, (i) => {
        const x = (i % 12) - 5.5,
          y = Math.floor(i / 12) - 5.5;
        box(
          x * 76 - 35,
          y * 76 - 35,
          70,
          70,
          Math.sin(x * y * 0.25) > 0 ? a : shadow,
          (Math.abs(x * y) % 2) * 16,
        );
      });
      break;
    case 4:
      oval(-62, 0, 414, 414, a);
      box(-490, 96, 980, 15, k);
      oval(285, -308, 112, 112, k);
      break;
    case 5:
      loop(34, (i) => oval(0, 0, 455, 152, i % 5 ? k : a, 4, i * 0.093));
      break;
    case 6:
      loop(4, (i) => {
        c.translate(0, 324);
        c.rotate((i - 1.5) * 0.51);
        c.translate(0, -336);
        c.scale(0.66, 1.4);
        card(i);
      });
      break;
    case 7:
      loop(42, (i) =>
        path(
          series(100, (t) => [
            t * 1000 - 500,
            i * 20 - 410 + 84 * Math.sin(t * 7 + i * 0.1),
          ]),
          k,
          10,
        ),
      );
      break;
    case 8:
      loop(16, (i) => {
        const w = Math.sqrt(460 ** 2 - ((i - 7.5) * 56) ** 2);
        box(-w + (i % 2 ? 34 : -34), i * 56 - 440, w * 2, 50, i % 2 ? k : a);
      });
      break;
    case 9:
      loop(3, (i) => pic(-475, i * 326 - 479, 950, 309));
      box(-490, -490, 28, 980, a);
      break;
    case 10:
      box(-405, -390, 810, 780, k);
      box(-94, -390, 188, 780, a);
      box(-405, -105, 810, 192, a);
      text(brand, 32, 104, k);
      break;
    case 11:
      oval(0, 0, 467, 467, shine(0, 0, 467));
      oval(0, 0, 493, 137, b, 6, -0.54);
      break;
    case 12:
      loop(6, (i) => text(brand, i * 152 - 312, 182, i === 3 ? a : k));
      break;
    case 13:
      oval(-143, 0, 320, 320, k);
      c.globalCompositeOperation = "multiply";
      oval(143, 0, 320, 320, a);
      break;
    case 14:
      loop(15, (i) => {
        c.rotate((i * T) / 15);
        oval(0, -233, 76, 237, a);
      });
      oval(0, 0, 132, 132, k);
      break;
    case 15:
      loop(36, (i) => {
        c.rotate(i % 2 ? 0.78 : -0.78);
        box(i * 40 - 720, -800, 26, 1600, i % 2 ? k : a);
      });
      break;
    case 16:
      loop(17, (i) => {
        c.rotate((i * T) / 17);
        path(
          [
            [0, 0],
            [0, -810],
            [142, -810],
          ],
          a,
        );
      });
      oval(0, 0, 136, 136, k);
      break;
    case 17:
      c.beginPath();
      c.arc(0, 0, 462, 0, T);
      c.clip();
      pic();
      break;
    case 18:
      loop(10, (i) =>
        path(
          [
            ...series(60, (t) => [
              1000 * t - 500,
              i * 105 - 450 + 68 * Math.sin(t * 8 + i),
            ]),
            [500, 500],
            [-500, 500],
          ],
          i % 2 ? a : k,
        ),
      );
      break;
    case 19:
      loop(4, (i) => {
        c.translate(0, i * 214 - 318);
        c.rotate(i % 2 ? 0.12 : -0.15);
        box(-457, -104, 914, 208, i % 2 ? k : a);
        text(brand, 54, 170, i % 2 ? a : k);
      });
      break;
    case 20:
      loop(7, (i) =>
        box(i * 130 - 455, 315 - i * 125, 128, 140 + i * 125, i % 2 ? a : k),
      );
      break;
    case 21:
      oval(0, 0, 475, 475, k);
      loop(26, (i) => oval(0, 0, i * 10 + 207, i * 10 + 207, b, 2));
      oval(0, 0, 192, 192, a);
      oval(0, 0, 20, 20, b);
      break;
    case 22:
      box(-336, -446, 672, 770, a, [336, 336, 0, 0]);
      box(-439, 325, 878, 120, k);
      oval(0, 84, 220, 220, b);
      break;
    case 23:
      loop(3, (i) => {
        c.rotate((T * i) / 3);
        path(
          [
            [0, 0],
            [398, 230],
            [398, -230],
            [0, -460],
            [0, 0],
          ],
          k,
          7,
        );
        box(-2, -500, 4, 1000, a);
      });
      break;
    case 24:
      loop(16, (i) => {
        c.translate((i % 4) * 240 - 360, Math.floor(i / 4) * 240 - 360);
        c.rotate((i * T) / 4);
        c.beginPath();
        c.moveTo(-120, -120);
        c.arc(-120, -120, 239, 0, T / 4);
        c.fillStyle = i % 3 ? a : k;
        c.fill();
      });
      break;
    case 25:
      loop(4, (i) => {
        c.translate(0, i * 206 - 412);
        path(
          [
            [-390, 0],
            [390, 58],
            [-390, 206],
          ],
          shine(0, 0, 500),
        );
        path(
          [
            [390, 58],
            [-390, 206],
            [390, 264],
          ],
          a,
        );
      });
      break;
    case 26:
      box(-420, -460, 840, 920, k, 28);
      loop(80, (i) =>
        oval(
          (i % 8) * 100 - 350,
          Math.floor(i / 8) * 90 - 405,
          28,
          28,
          i % 7 ? b : a,
        ),
      );
      break;
    case 27:
      c.shadowBlur = 36;
      c.shadowColor = a;
      path(
        series(350, (t) => [
          422 * Math.sin(t * T * 3),
          410 * Math.cos(t * T * 2),
        ]),
        a,
        21,
      );
      break;
    case 28:
      pic();
      box(-14, -500, 28, 1000, b);
      break;
    case 29:
      loop(8, (i) => {
        const x = Math.sin(i * 2.42) * 269,
          y = Math.cos(i * 2.42) * 257,
          r = 140 + i * 13;
        oval(x, y, r, r, shine(x, y, r));
      });
      break;
    case 30:
      oval(0, 0, 452, 452, a);
      loop(11, (i) => {
        oval(0, 0, 1 + i * 45, 452, b, 6);
        oval(0, 0, 452, i * 45 + 1, b, 6);
      });
      break;
    case 31:
      text([...brand][0], 353, 1040, k);
      box(-500, -45, 1000, 90, a);
      break;
    case 32:
      loop(32, (i) =>
        path(
          series(180, (t) => {
            const r =
              (i + 1) * (12 + 2 * Math.cos(t * T * 5) + Math.sin(t * T * 9));
            return [r * Math.sin(t * T), r * Math.cos(t * T)];
          }),
          a,
          4,
        ),
      );
      break;
    case 33:
      oval(0, -156, 310, 310, a);
      box(-500, 72, 1000, 430, b);
      loop(12, (i) =>
        box(-362 + i * 21, 88 + i * 32, 724 - i * 42, 26 - i * 2, k),
      );
      break;
    case 34:
      text([...brand][0], 433, 1670, k, "italic");
      break;
    case 35:
      c.rotate(-0.7);
      loop(2, (i) => {
        c.beginPath();
        c.roundRect(i * 331 - 541, -190, 750, 380, 190);
        c.lineWidth = 86;
        c.strokeStyle = i ? k : a;
        c.stroke();
      });
      break;
    case 36:
      loop(22, (i) => oval(0, i * 29 - 299, 470 - i * 8, 140, a, 8, i * 0.035));
      break;
    case 37:
      pic();
      c.globalAlpha = 0.58;
      box(-500, -500, 1000, 1000, b);
      break;
    case 38:
      loop(50, (i) =>
        box(
          i * 19 - 470,
          -392,
          2 + (brand.charCodeAt(i % brand.length) % 15),
          710,
          k,
        ),
      );
      text(brand, 427, 89, k);
      break;
    case 39:
      path(
        series(88, (t) => {
          const r = Math.round(t * 88) % 2 ? 410 : 472;
          return [r * Math.sin(T * t), r * Math.cos(T * t)];
        }),
        a,
      );
      text(brand, 67, 180, b);
      break;
    case 40:
      loop(6, (i) => {
        c.shadowColor = "#0005";
        c.shadowOffsetY = -10;
        path(
          [
            ...series(52, (t) => [
              t * 1000 - 500,
              i * 153 - 424 + 38 * Math.sin(t * 793 + i) + 90 * t,
            ]),
            [500, 510],
            [-500, 510],
          ],
          [k, a, b][i % 3],
        );
      });
      break;
    case 41:
      loop(98, (i) =>
        path(
          [
            [452 * Math.sin(i), 452 * Math.cos(i)],
            [276 * Math.sin(i * 2), 276 * Math.cos(i * 2)],
          ],
          i % 2 ? a : k,
          3,
        ),
      );
      break;
    case 42:
      box(-500, -355, 1000, 710, a);
      pic(-500, -343, 1000, 686);
      break;
    case 43:
      loop(10, (i) => {
        c.beginPath();
        c.arc(0, 155, 455 - i * 46, Math.PI, T);
        c.strokeStyle = i % 2 ? k : a;
        c.lineWidth = 47;
        c.stroke();
      });
      break;
    case 44:
      c.setLineDash([26, 17]);
      loop(21, (i) =>
        path(
          series(60, (t) => [
            t * 1000 - 500,
            i * 44 - 450 + 44 * Math.sin(t * 7 + i * 0.3),
          ]),
          i % 4 ? k : a,
          9,
        ),
      );
      break;
    case 45:
      loop(6, (i) =>
        box(-441, i * 155 - 461, 882, 146, shine(0, i * 155 - 330, 590), 73),
      );
      break;
    case 46:
      path(
        [
          [-285, 283],
          [221, -384],
          [693, 86],
          [301, 723],
        ],
        a,
      );
      box(-287, -385, 510, 671, k);
      break;
    case 47:
      loop(5, (i) => {
        c.rotate((i * T) / 5);
        oval(0, 0, 439, 162, k, 4);
        oval(439, 0, 47, 47, a);
      });
      break;
    case 48:
      box(-435, -484, 870, 968, k);
      box(-426, -475, 852, 950, b);
      box(-405, -454, 810, 908, k);
      pic(-390, -439, 780, 878);
      break;
    case 49:
      loop(6, (i) => {
        c.translate(i * 150 - 450, 0);
        const y = i % 2 ? 120 : -120;
        path(
          [
            [0, -316 + y],
            [150, -316 - y],
            [150, 316 - y],
            [0, 316 + y],
          ],
          i % 2 ? a : k,
        );
      });
      break;
  }
}
