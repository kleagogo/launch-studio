export type Study = {
  id: string;
  title: string;
  artist: string;
  date: string;
  url: string;
  group: string;
  medium: string;
  colors: string[];
  tone: string;
  detail: string;
  focus: string;
};
export const groups = [
  "Graphic prints",
  "Printed type",
  "Surface rhythm",
  "Object studies",
  "Light studies",
  "Ink gestures",
  "Color fields",
  "Negative space",
  "Ornament",
  "Silhouettes",
  "Horizon lines",
];
// Name, paper, ink, signal, type treatment, reference collection, intent
const specs = `Signal press f4f1ea 080c12 94fa24 bold 0 Stack offset sheets like a physical brand kit
Night archive 080c12 f4f1ea 94fa24 sans 7 Draw concentric contours around a single point
Museum proof ece4d4 272218 bd3728 serif 1 Hang an artwork inside a generous mat
Terminal green 102b20 e6ffcc b8ff37 mono 2 Build a modular matrix of pixels
Ultramarine 173ae6 fdf9eb ff653b bold 6 Set a hot sun against cold space
Wire study fcf9ed 19191a 284aff mono 8 Rotate a cage of fine wire loops
Rose index ffcede 3c1025 f13735 serif 3 Fan out colored index cards
Optical black 131315 fbf9ec fffeef bold 7 Bend parallel lines into a wave
Citrus cut f9e836 241e19 f96d16 bold 9 Cut a circle into interlocking strips
Studio contact e4e4e0 161616 d52c10 mono 4 Sequence three crops like a film strip
Parcel red ed3c23 190e09 f9e8c1 bold 3 Bind an oversized box with crossing bands
Dusk gradient 241936 fcf1ec ff80a1 serif 6 Fade an orbital glow into a dark field
Concrete type cccbc4 131310 ff4b22 bold 1 Repeat the brand in a concrete tower
Riso blue fcdfc3 182c72 ff544d sans 0 Overprint two discs with displaced registration
Paper bloom f5ede7 33121b db235a serif 8 Turn ellipses into a radial flower
Carbon weave 151819 f0ebe0 8cc1ed mono 2 Interlace two diagonal grids
Solar flag ffc125 171112 f64119 bold 6 Split the field with angular rays
Fog lens e1e4e5 1a2229 657694 sans 4 Frame a detail through a round aperture
Tidal ink 082f4b e9f6fc 59d9ff serif 5 Layer rolling bands in ocean tones
Label maker f9f6e1 242313 e1ed32 mono 1 Scatter strips of type at alternating angles
Jade steps d2e6cf 0b3328 479965 sans 9 Build a stair from solid blocks
Violet vinyl 351b60 fceeff c6aaff bold 7 Etch fine grooves around a record label
Clay gallery dab59c 36160a 913b22 serif 3 Pair a sculptural arch with a plinth
Drafting room 103a97 eaf7ff 69efff mono 8 Draw an axonometric cube with construction lines
Saffron grid f8ecd1 371817 f99c17 bold 2 Alternate quarter circles on a tile grid
Copper foil 281f1b fff0db d18a54 serif 3 Fold a metallic ribbon into facets
Punch card f1eddc 22251e f56031 mono 7 Knock circular holes out of a ticket
Neon trace 110e21 faf3ff f43ada sans 5 Sweep a luminous loop across black
Winter diptych e8f0f3 152537 4281c2 serif 4 Split a single image across two panels
Orchid foam f0ceff 271038 cf3be0 bold 9 Inflate shaded bubbles in a cluster
Plum atlas 351831 f7e4c9 f7a35a serif 0 Project latitude lines on a globe
Redline fff8ed 301613 e8321b mono 1 Cross a giant initial with a proofing rule
Walnut grain 37251a f6edca db9f6d serif 5 Nest uneven organic rings
Pool reflection a1f2eb 102b33 097eb1 sans 6 Mirror a disk in rippled water
Mono specimen f6f5f2 151515 a7a6a0 serif 1 Crop an italic initial to its counter
Mint relay c4f7d8 002916 009857 bold 8 Link two heavy chain loops
Plasma trails 230812 fceade ff5636 sans 4 Trace repeated arcs in perspective
Sunprint 1e3880 f4efe2 91befd serif 5 Reveal an image in a cyan wash
Acid barcode dbff23 101310 ffffff mono 2 Encode the name as variable bars
Cherry seal fce6dc 5a1618 cd132c bold 9 Stamp a serrated medallion
Cut paper f7cba3 212a26 108369 serif 0 Layer torn edges with hard shadows
Ice lattice f2fbff 162552 729cff mono 8 Connect points on two circular paths
Cinema still 161619 fef6dd ffc525 serif 4 Crop to an ultrawide film frame
Coral cascade ff775f 2b1410 ffe5d2 bold 6 Step down a sequence of nested arches
Indigo stitch 212348 f4eee6 fb9384 mono 2 Use running stitches to define a seam
Sunset stack 401434 fceccf fe6836 sans 6 Balance pill shapes in a warm gradient
Slate monolith c9d1da 161e2d 3e5272 bold 9 Cast a long shadow from a slab
Opal orbit eee9ff 252142 8574f4 sans 7 Suspend satellites on tilted rings
Bookplate f2e7ca 352612 954322 serif 1 Bound an engraving with a double keyline
Electric fold 1c1824 f7f4ff c2fa32 bold 5 Zigzag a bright accordion across the page`;
export const directions = specs.split("\n").map((line, id) => {
  const [, name, bg, ink, accent, font, g, idea] = line.match(
    /^(.+?) (\w{6}) (\w{6}) (\w{6}) (\w+) (\d+) (.+)$/,
  )!;
  return {
    id,
    name,
    bg: "#" + bg,
    ink: "#" + ink,
    accent: "#" + accent,
    font,
    group: groups[+g],
    idea,
  };
});
// Normalized headline and art rectangles, in a 100 × 100 field
const frames: [string, number[], number[]][] = [
  ["Cover", [6, 12, 88, 26], [4, 41, 92, 55]],
  ["Billboard", [6, 64, 88, 30], [4, 10, 92, 51]],
  ["Masthead", [6, 11, 88, 16], [0, 30, 100, 70]],
  ["Caption", [6, 76, 88, 20], [0, 10, 100, 63]],
  ["Left rail", [6, 14, 39, 76], [48, 11, 52, 84]],
  ["Right rail", [54, 12, 40, 82], [0, 12, 51, 82]],
  ["Horizon", [6, 14, 88, 42], [0, 61, 100, 33]],
  ["Pedestal", [6, 49, 88, 43], [10, 10, 80, 36]],
  ["Corner", [6, 12, 65, 33], [24, 48, 76, 52]],
  ["Counterpoint", [31, 58, 63, 38], [0, 11, 67, 44]],
  ["Spine", [6, 13, 28, 80], [37, 13, 60, 78]],
  ["Margin", [68, 12, 26, 80], [3, 12, 62, 80]],
  ["Inset", [12, 15, 76, 24], [14, 45, 72, 46]],
  ["Gallery", [10, 68, 80, 24], [14, 12, 72, 52]],
  ["Lower left", [6, 61, 62, 33], [29, 11, 71, 47]],
  ["Upper right", [33, 12, 61, 29], [0, 45, 68, 54]],
  ["Broadside", [6, 15, 57, 76], [66, 10, 34, 90]],
  ["Column", [41, 12, 53, 80], [0, 10, 37, 90]],
  ["Headline", [6, 12, 88, 54], [2, 70, 96, 28]],
  ["Footnote", [6, 81, 88, 14], [6, 11, 88, 67]],
];
export const layouts = frames.flatMap(([label, text, art], frame) =>
  ["Open", "Circle", "Triptych", "Arch", "Tilt"].map((shape, mask) => ({
    id: frame * 5 + mask,
    name: label + " / " + shape,
    text,
    art,
    mask,
    frame,
  })),
);
