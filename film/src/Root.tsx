import { AbsoluteFill, Composition, Sequence, staticFile } from "remotion";
import { AnnounceTitle } from "./scenes/announce-title";
import { HeroLaunch } from "./scenes/hero-launch";
import { TextReveal } from "./scenes/text-reveal";

const INK = "#080C12";
const PAPER = "#F4F1EA";

function Film() {
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Sequence durationInFrames={140}>
        <AnnounceTitle
          eyebrow="One link"
          title="Pitho"
          tagline="The current brand, for every client."
          voidColor={INK}
          fieldColor={INK}
          paperColor={PAPER}
          titleColor={INK}
          nightColor={INK}
          glowColor={PAPER}
          glowStrength={0.08}
          taglineColor={PAPER}
          inkColor={PAPER}
          symbolPath=""
          fontFamily="Inter"
        />
      </Sequence>
      <Sequence from={140} durationInFrames={180}>
        <HeroLaunch
          heading="Logos, colors, type."
          image1={staticFile("hub.png")}
          image2={staticFile("colors.png")}
          mode="dark"
          fontFamily="Inter"
          theme={{ background: INK, foreground: PAPER }}
        />
      </Sequence>
      <Sequence from={320} durationInFrames={180}>
        <HeroLaunch
          heading="The rules stay with the files."
          image1={staticFile("type.png")}
          image2={staticFile("story.png")}
          mode="dark"
          fontFamily="Inter"
          theme={{ background: INK, foreground: PAPER }}
        />
      </Sequence>
      <Sequence from={500} durationInFrames={120}>
        <AbsoluteFill style={{ backgroundColor: INK }}>
          <TextReveal
            text="Send one link. They have the brand."
            color={PAPER}
            fontSize={72}
            fontWeight={500}
            fontFamily="Inter"
            mode="dark"
          />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
}

export function RemotionRoot() {
  return (
    <Composition
      id="PithoLaunch"
      component={Film}
      durationInFrames={620}
      fps={30}
      width={1920}
      height={1080}
    />
  );
}
