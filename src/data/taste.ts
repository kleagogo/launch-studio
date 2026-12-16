export type Lesson = {
  id: string;
  group: string;
  small: string;
  move: string;
  stop: string;
  from: string;
  file?: string;
};

export const kept = 3409;
export const studied = 36;

export const held = [
  {
    name: "Animate UI",
    why: "MIT plus a Commons Clause. Fine inside a product. Not fine to republish as a pack, so the source stays on their registry.",
  },
  {
    name: "React Bits",
    why: "Same clause, and it also forbids a port. Use it in an app. Do not copy it into this folder.",
  },
  {
    name: "Aceternity UI",
    why: "Listed on the index, but no public license we could confirm. Study the demos. Do not vendor the source.",
  },
];

export const lessons: Lesson[] = [
  {
    id: "marquee",
    group: "One move",
    small: "A row of logos.",
    move: "Let it travel, and fade the two edges so the row belongs to the page.",
    stop: "Do not also spin, glow, or recolor the marks.",
    from: "Magic UI",
    file: "magicuidesign__magicui__marquee.md",
  },
  {
    id: "blur-fade",
    group: "Type",
    small: "A sentence you want read.",
    move: "It arrives already almost there. A short blur, then it is still.",
    stop: "Not for a headline that needs to be performed. That is a different scene.",
    from: "Magic UI",
    file: "magicuidesign__magicui__blur-fade.md",
  },
  {
    id: "shimmer",
    group: "Type",
    small: "One word that should catch the eye.",
    move: "A light crosses it once.",
    stop: "Never the whole paragraph. A shimmer on everything is a shimmer on nothing.",
    from: "Motion Primitives",
    file: "ibelick__motion-primitives__text-shimmer.md",
  },
  {
    id: "morph",
    group: "Type",
    small: "A line with two true endings.",
    move: "The shared letters stay. The rest swaps.",
    stop: "Only when the product really has two states. Not as a trick.",
    from: "Motion Primitives",
    file: "ibelick__motion-primitives__text-morph.md",
  },
  {
    id: "marker",
    group: "Type",
    small: "A sentence, and the one word it was written for.",
    move: "A mark draws itself under that word, the way a person would.",
    stop: "One mark. A second underline starts to look like a worksheet.",
    from: "kokonut/ui",
    file: "kokonut-labs__kokonutui__marker-text.md",
  },
  {
    id: "card",
    group: "Surface",
    small: "A quiet card.",
    move: "The border wakes only where the pointer is.",
    stop: "The card does not bounce, tilt, and glow. Pick the border.",
    from: "Magic UI",
    file: "magicuidesign__magicui__magic-card.md",
  },
  {
    id: "beam",
    group: "Surface",
    small: "The one object on the page that matters.",
    move: "A thin light runs the edge, once, slowly.",
    stop: "If two things have a beam, neither is the subject.",
    from: "Magic UI",
    file: "magicuidesign__magicui__border-beam.md",
  },
  {
    id: "blur-edge",
    group: "Surface",
    small: "Something that scrolls past the frame.",
    move: "The edge dissolves. The content feels like it continues.",
    stop: "Do not blur the middle. The middle is what they came to read.",
    from: "Magic UI",
    file: "magicuidesign__magicui__progressive-blur.md",
  },
  {
    id: "shift",
    group: "Surface",
    small: "A card in a set.",
    move: "A few pixels of travel. Enough to feel chosen.",
    stop: "A 3D flip on every card is a toy, not a set.",
    from: "Cult UI",
    file: "nolly-studio__cult-ui__shift-card.md",
  },
  {
    id: "frame",
    group: "The product",
    small: "A screenshot.",
    move: "Put it in a browser or a phone. The frame is the caption. The picture is the product.",
    stop: "Do not decorate the bezel. Do not invent UI that the product does not have.",
    from: "Magic UI and Eldora UI",
    file: "magicuidesign__magicui__safari.md",
  },
  {
    id: "bento",
    group: "The product",
    small: "Six features.",
    move: "Give them different weights. One cell is the product. The others are quieter.",
    stop: "Six equal cards with an icon and a sentence is a list, not a layout.",
    from: "Magic UI",
    file: "magicuidesign__magicui__bento-grid.md",
  },
  {
    id: "announce",
    group: "A scene",
    small: "A name and one line.",
    move: "Four shots. An eyebrow, the name, the line, then out.",
    stop: "No second tagline. The cut is the ending.",
    from: "snapcn",
    file: "snapcndev__snapcn__announce-title.md",
  },
  {
    id: "hero",
    group: "A scene",
    small: "Two pictures of the product.",
    move: "They slide into a pair. The line appears above them, late.",
    stop: "The pictures do the selling. The type does not explain the pictures.",
    from: "snapcn",
    file: "snapcndev__snapcn__hero-launch.md",
  },
  {
    id: "phone",
    group: "A scene",
    small: "One screen recording.",
    move: "The phone rises, or the camera cranes up the glass, then settles.",
    stop: "One entrance. A float loop after that is enough life.",
    from: "snapcn",
    file: "snapcndev__snapcn__phone-frame.md",
  },
  {
    id: "reveal",
    group: "A scene",
    small: "A sentence spoken aloud.",
    move: "Words land in time with the voice. Blur in, then still.",
    stop: "If there is no voice, do not perform the sentence. Use blur-fade instead.",
    from: "snapcn",
    file: "snapcndev__snapcn__text-reveal.md",
  },
];
