import React from "react";
import {
  PAINT,
  CORNER,
  HAIRLINE,
  TAB_UNDERLINE,
} from "../illustrations/paint.js";
import {
  CardBox,
  Layer,
  Modal,
  Popup,
  Rect,
  Rule,
  SkeletonBar,
} from "../illustrations/primitives.jsx";
import { LogoConstruction } from "../illustrations/shapes.jsx";
import { usePageContrast } from "../lib/use-page-contrast.js";
import { HeroDrawing, HeroPane } from "./HeroDrawing.jsx";
import { BentoCell } from "./bento.jsx";
import { Glyph } from "./glyphs.jsx";

/**
 * The Foundations heroes: each foundation as one object, cropped to what
 * matters, drawn from the illustration kit and painted by its roles. Text is
 * soft skeleton bars; the one accent (brand bold) sits on the subject. Real
 * glyphs appear only in the Typography specimen. Coordinates are kit units
 * (1 = 2px) from the stage's corner; a drawing bleeds past the stage where the
 * picture is a crop. Color has its own file (`ColorHero.jsx`); Motion and
 * Sound are drawn by their own tickets.
 */

/** The mouse pointer: the kit's pointer roles. */
export const Pointer = ({ x, y }) => (
  <path
    transform={`translate(${x} ${y}) scale(1.5)`}
    d="M0 0 l0 12 l3 -3 l2.5 5.5 l2 -1 l-2.5 -5.5 l4.5 0 z"
    fill={PAINT.pointer}
    stroke={PAINT.pointerEdge}
  />
);

/** A rounded outline in the selected-border weight: an edge that is the subject. */
const BoldEdge = ({ x, y, w, h, fill, corner = "card" }) => {
  const radius = `min(${CORNER[corner]}, ${Math.min(w, h) / 2}px)`;
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      fill={fill ?? "none"}
      stroke={PAINT.accent}
      style={{ ...TAB_UNDERLINE, rx: radius, ry: radius }}
    />
  );
};

/** The brand ramp, light to dark: the accent tinted by opacity over the card, then the boldest brand step. */
const BRAND_RAMP = [
  { fill: PAINT.accent, opacity: 0.18 },
  { fill: PAINT.accent, opacity: 0.4 },
  { fill: PAINT.accent, opacity: 0.7 },
  { fill: PAINT.accent, opacity: 1 },
  { fill: PAINT.swatchBrandBoldest, opacity: 1 },
];
const NEUTRALS = [PAINT.swatchNeutral1, PAINT.swatchNeutral2, PAINT.swatchNeutral3, PAINT.swatchNeutral4, PAINT.swatchNeutral5];
const ELEVATIONS = [PAINT.cardShadow, PAINT.popupShadow, PAINT.modalShadow];

/**
 * The foundations side by side, sized by weight: color tall at the left (the
 * brand ramp over the neutrals), type and grid stacked in the middle, elevation
 * ringed at the top right, icons and motion small under it. The bento runs the
 * frame's width, past the stage. The type cell's "Aa" is a specimen, like the
 * Typography hero's: the one place a hero sets real letterforms.
 */
export const OverviewHero = () => (
  <HeroDrawing>
    <BentoCell name="color" x={-80} y={-5} w={145} h={170}>
      {BRAND_RAMP.map(({ fill, opacity }, i) => (
        <Rect key={i} x={-66 + i * 24} y={9} w={20} h={85} fill={fill} opacity={opacity} corner="cardImage" />
      ))}
      {NEUTRALS.map((fill, i) => (
        <Rect key={fill} x={-66 + i * 24} y={102} w={20} h={49} fill={fill} stroke={i === 0 ? PAINT.illustrationEdge : undefined} corner="cardImage" />
      ))}
    </BentoCell>
    <BentoCell name="type" x={75} y={-5} w={165} h={80}>
      <text
        x={89}
        y={45}
        aria-hidden="true"
        fill={PAINT.glyph}
        style={{ fontFamily: "var(--type-family-brand-heading)", fontWeight: "var(--type-weight-medium)", fontSize: 46 }}
      >
        Aa
      </text>
      <Rule x1={89} x2={226} y1={49} y2={49} stroke={PAINT.illustrationEdge} />
      <SkeletonBar x={155} y={18} w={65} h={5} heading />
      <SkeletonBar x={155} y={29} w={50} />
    </BentoCell>
    <BentoCell name="grid" x={75} y={85} w={165} h={80}>
      {Array.from({ length: 12 }, (_, k) => (
        <Rect key={k} x={89 + k * 11.75} y={99} w={8} h={52} fill={PAINT.accent} opacity={0.22} corner="icon" />
      ))}
    </BentoCell>
    <BentoCell name="elevation" x={250} y={-5} w={130} h={80} accent>
      {ELEVATIONS.map((shadow, i) => (
        <React.Fragment key={shadow}>
          <Layer x={268 + i * 17} y={9 + i * 8} w={60} h={38} fill={PAINT.popupSurface} shadow={shadow} corner="popup" />
          <Rect x={268 + i * 17} y={9 + i * 8} w={60} h={38} stroke={PAINT.frameDivider} corner="popup" />
        </React.Fragment>
      ))}
    </BentoCell>
    <BentoCell name="icons" x={250} y={85} w={60} h={80}>
      {["calendar", "bell", "search", "star"].map((name, i) => (
        <Glyph key={name} name={name} x={261 + (i % 2) * 22} y={100 + Math.floor(i / 2) * 26} size={16} />
      ))}
    </BentoCell>
    <BentoCell name="motion" x={320} y={85} w={60} h={80}>
      <path d="M328 145 C338 95 345 98 352 115 S363 130 372 125" fill="none" stroke={PAINT.accent} strokeLinecap="round" style={TAB_UNDERLINE} />
      <circle cx={372} cy={125} r={3} fill={PAINT.accent} />
    </BentoCell>
  </HeroDrawing>
);

export const AccessibilityHero = () => (
  <HeroDrawing>
    <rect
      x={45}
      y={35}
      width={210}
      height={90}
      fill="none"
      stroke={PAINT.axis}
      strokeDasharray="3 3"
      style={{ ...HAIRLINE, rx: CORNER.card, ry: CORNER.card }}
    />
    <Rect
      x={70}
      y={54}
      w={160}
      h={52}
      fill={PAINT.cardSurface}
      stroke={PAINT.fieldBorder}
      corner="full"
    />
    <BoldEdge x={66} y={50} w={168} h={60} corner="full" />
    <SkeletonBar x={110} y={78} w={80} h={5} />
    <Pointer x={206} y={88} />
  </HeroDrawing>
);

export const BorderHero = () => (
  <HeroDrawing>
    <Rect
      x={-140}
      y={15}
      w={310}
      h={100}
      fill={PAINT.cardSurface}
      stroke={PAINT.fieldBorder}
      corner="card"
    />
    <SkeletonBar x={-80} y={35} w={120} h={5} heading />
    <BoldEdge x={-140} y={55} w={380} h={100} fill={PAINT.cardSurface} />
    <SkeletonBar x={-80} y={80} w={150} h={5} heading />
    <SkeletonBar x={-80} y={95} w={110} h={4} />
  </HeroDrawing>
);

const Layers = () => (
  <>
    <Rect
      x={25}
      y={85}
      w={250}
      h={75}
      fill={PAINT.pageSurface}
      stroke={PAINT.illustrationEdge}
      corner="section"
    />
    <CardBox x={50} y={55} w={200} h={65} />
    <Popup x={75} y={25} w={150} h={55} />
    <Modal x={100} y={-2} w={100} h={45} accent divider={false} closeButton />
  </>
);

export const ElevationHero = () => {
  const contrast = usePageContrast();
  return (
    <>
      {["light", "dark"].map((mode) => (
        <HeroPane key={mode} mode={mode} contrast={contrast}>
          <HeroDrawing>
            <Layers />
          </HeroDrawing>
        </HeroPane>
      ))}
    </>
  );
};

export const ElevationLayersHero = () => (
  <HeroDrawing>
    <Rect x={24} y={118} w={252} h={26} fill={PAINT.frameSunken} stroke={PAINT.illustrationEdge} corner="card" />
    <Rect x={40} y={92} w={220} h={26} fill={PAINT.pageSurface} stroke={PAINT.illustrationEdge} corner="card" />
    <Layer x={58} y={66} w={184} h={26} fill={PAINT.pageSurface} shadow={PAINT.overflowShadow} corner="card" />
    <Layer x={78} y={40} w={144} h={26} fill={PAINT.popupSurface} shadow={PAINT.popupShadow} corner="popup" />
    <Modal x={98} y={10} w={104} h={34} accent divider={false} closeButton />
  </HeroDrawing>
);

export const ElevationRampHero = () => (
  <HeroDrawing>
    {[
      { cx: 74, fill: PAINT.cardSurface, shadow: PAINT.cardShadow, stroke: PAINT.illustrationEdge },
      { cx: 122, fill: PAINT.pageSurface, shadow: PAINT.overflowShadow, stroke: PAINT.illustrationEdge },
      { cx: 170, fill: PAINT.popupSurface, shadow: PAINT.popupShadow, stroke: PAINT.illustrationEdge },
      { cx: 218, fill: PAINT.modalSurface, shadow: PAINT.modalShadow, stroke: PAINT.accent },
    ].map((disc) => (
      <g key={disc.cx}>
        <Layer x={disc.cx - 34} y={46} w={68} h={68} fill={disc.fill} shadow={disc.shadow} corner="full" />
        <circle cx={disc.cx} cy={80} r={34} fill="none" stroke={disc.stroke} style={HAIRLINE} />
      </g>
    ))}
  </HeroDrawing>
);

/** Twelve columns, a gutter of 8 units, a 440-unit run: the frame's own grid. */
const GRID = { x: -70, w: 440, cols: 12, gutter: 8 };
const colW = (GRID.w - GRID.gutter * (GRID.cols - 1)) / GRID.cols;
const span = (col, n) => ({
  x: GRID.x + col * (colW + GRID.gutter),
  w: colW * n + GRID.gutter * (n - 1),
});

export const GridHero = () => (
  <HeroDrawing>
    {Array.from({ length: GRID.cols }, (_, c) => (
      <Rect
        key={c}
        x={GRID.x + c * (colW + GRID.gutter)}
        y={-20}
        w={colW}
        h={200}
        fill={PAINT.accent}
        opacity={0.08}
      />
    ))}
    {[
      [0, 8, 10, 60],
      [0, 3, 82, 70],
      [3, 6, 82, 70],
      [9, 3, 82, 70],
    ].map(([c, n, y, h]) => {
      const { x, w } = span(c, n);
      return <CardBox key={`${c}-${y}`} x={x} y={y} w={w} h={h} />;
    })}
    <Rect
      x={span(8, 4).x}
      y={10}
      w={span(8, 4).w}
      h={60}
      fill={PAINT.accent}
      corner="card"
    />
  </HeroDrawing>
);

/** The set, five across and two down. */
const ICON_SET = ["calendar", "user", "bell", "search", "chat", "check", "star", "folder", "clock", "book"];

/** Ten different icons in one style, each on its own tile; the bell, the subject, takes the brand color and nothing else. */
export const IconographyHero = () => {
  const cell = 48;
  const gap = 10;
  const x0 = (300 - (5 * cell + 4 * gap)) / 2;
  const y0 = 15;
  return (
    <HeroDrawing>
      {ICON_SET.map((name, i) => {
        const x = x0 + (i % 5) * (cell + gap);
        const y = y0 + Math.floor(i / 5) * (cell + gap);
        return (
          <g key={name}>
            <CardBox x={x} y={y} w={cell} h={cell} />
            <Glyph name={name} x={x + 12} y={y + 12} size={24} stroke={name === "bell" ? PAINT.accent : undefined} />
          </g>
        );
      })}
    </HeroDrawing>
  );
};

export const IllustrationsHero = () => (
  <HeroDrawing>
    <g transform="rotate(-8 120 80)">
      <CardBox x={15} y={15} w={210} h={130} />
    </g>
    <g transform="rotate(-3 150 80)">
      <CardBox x={45} y={15} w={210} h={130} />
    </g>
    <g transform="rotate(3 175 82)">
      <Rect
        x={70}
        y={17}
        w={210}
        h={130}
        fill={PAINT.frameSunken}
        stroke={PAINT.illustrationEdge}
        corner="card"
      />
      <CardBox x={130} y={47} w={90} h={70} accent />
      <SkeletonBar x={140} y={59} w={50} h={5} heading />
      <SkeletonBar x={140} y={71} w={60} h={4} />
    </g>
  </HeroDrawing>
);

/** The kit's own parts laid side by side: a surface, a row of text, and one accented card. */
export const DiagramKitHero = () => (
  <HeroDrawing>
    <CardBox x={20} y={35} w={80} h={90} />
    <CardBox x={110} y={35} w={80} h={90} accent />
    <Rect x={200} y={35} w={80} h={90} fill={PAINT.frameSunken} stroke={PAINT.illustrationEdge} corner="card" />
    <SkeletonBar x={212} y={55} w={52} h={5} heading />
    <SkeletonBar x={212} y={70} w={40} h={4} />
  </HeroDrawing>
);

export const LogosHero = () => (
  <HeroDrawing>
    <LogoConstruction x={75} y={5} size={150} accent mark />
  </HeroDrawing>
);

export const RadiusHero = () => (
  <HeroDrawing>
    <rect
      x={50}
      y={25}
      width={450}
      height={300}
      rx={80}
      ry={80}
      fill={PAINT.cardSurface}
      stroke={PAINT.illustrationEdge}
      style={HAIRLINE}
    />
    <circle
      cx={130}
      cy={105}
      r={80}
      fill="none"
      stroke={PAINT.axis}
      strokeDasharray="2 3"
      style={HAIRLINE}
    />
    <line
      x1={130}
      y1={105}
      x2={73.4}
      y2={48.4}
      stroke={PAINT.annotation}
      style={HAIRLINE}
    />
    <path
      d="M50 105 A80 80 0 0 1 130 25"
      fill="none"
      stroke={PAINT.accent}
      strokeLinecap="round"
      style={TAB_UNDERLINE}
    />
    <circle cx={130} cy={105} r={2.5} fill={PAINT.annotation} />
  </HeroDrawing>
);

/** The dimension ladder: each step a bar as wide as its value, the five core sizes outlined, the default 32 in the brand color. */
const LADDER = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80];
const CORE = new Set([16, 24, 32, 40, 48]);

export const DimensionsHero = () => {
  let x = -30;
  return (
    <HeroDrawing>
      {LADDER.map((step) => {
        const width = step * 0.8;
        const at = x;
        x += width + 4;
        return (
          <React.Fragment key={step}>
            <Rect x={at} y={20} w={width} h={110} fill={PAINT.zone} />
            {CORE.has(step) && (
              <Rect
                x={at}
                y={20}
                w={width}
                h={110}
                stroke={step === 32 ? PAINT.accent : PAINT.measureLine}
              />
            )}
          </React.Fragment>
        );
      })}
    </HeroDrawing>
  );
};

/** The spacing scale, in kit units: each step a square its own size. */
const STEPS = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];

export const SpacingHero = () => {
  let x = -40;
  const base = 130;
  return (
    <HeroDrawing>
      {STEPS.map((s) => {
        const size = s * 0.7;
        const at = x;
        x += size + 10;
        return s === 16 ? (
          <Rect
            key={s}
            x={at}
            y={base - size}
            w={size}
            h={size}
            fill={PAINT.accent}
            corner="icon"
          />
        ) : (
          <Rect
            key={s}
            x={at}
            y={base - size}
            w={size}
            h={size}
            fill={PAINT.accent}
            opacity={0.18}
            corner="icon"
          />
        );
      })}
      <Rule
        x1={-50}
        x2={320}
        y1={base + 0.5}
        y2={base + 0.5}
        stroke={PAINT.fieldBorder}
      />
    </HeroDrawing>
  );
};

const CHIP_ROWS = [
  { y: 10, x: -120, ws: [90, 70, 110, 80, 100] },
  { y: 58, x: -100, ws: [75, 115, 85, 95, 70] },
  { y: 106, x: -80, ws: [105, 80, 70, 110, 90] },
];

export const TokensHero = () => (
  <HeroDrawing>
    {CHIP_ROWS.map((row, r) => {
      let x = row.x;
      return row.ws.map((w, k) => {
        const at = x;
        x += w + 10;
        const subject = r === 1 && k === 2;
        return (
          <g key={`${r}-${k}`}>
            {subject ? (
              <BoldEdge
                x={at}
                y={row.y}
                w={w}
                h={32}
                fill={PAINT.cardSurface}
                corner="full"
              />
            ) : (
              <Rect
                x={at}
                y={row.y}
                w={w}
                h={32}
                fill={PAINT.cardSurface}
                stroke={PAINT.illustrationEdge}
                corner="full"
              />
            )}
            <circle
              cx={at + 16}
              cy={row.y + 16}
              r={9}
              fill={subject ? PAINT.accent : PAINT.placeholderText}
            />
            <SkeletonBar x={at + 31} y={row.y + 14} w={w - 45} h={4} />
          </g>
        );
      });
    })}
  </HeroDrawing>
);

/** Google Sans Flex's cap height and x-height as a share of the em: the guides are measured from the glyphs. */
const CAP = 0.72;
const X_HEIGHT = 0.527;
const SIZE = 130;
const BASELINE = 130;

const Specimen = ({ x, family, weight }) => (
  <text
    x={x}
    y={BASELINE}
    textAnchor="middle"
    aria-hidden="true"
    fill={PAINT.glyph}
    style={{
      fontFamily: family,
      fontWeight: weight,
      fontSize: SIZE,
      letterSpacing: "-0.02em",
    }}
  >
    Aa
  </text>
);

export const TypographyHero = () => (
  <HeroDrawing>
    <Rule
      x1={-100}
      x2={400}
      y1={BASELINE - SIZE * CAP}
      y2={BASELINE - SIZE * CAP}
      stroke={PAINT.axis}
      dash="2 3"
    />
    <Rule
      x1={-100}
      x2={400}
      y1={BASELINE - SIZE * X_HEIGHT}
      y2={BASELINE - SIZE * X_HEIGHT}
      stroke={PAINT.axis}
      dash="2 3"
    />
    <Rule
      x1={150}
      x2={150}
      y1={15}
      y2={BASELINE + 20}
      stroke={PAINT.frameDivider}
    />
    <Specimen
      x={35}
      family="var(--type-family-heading)"
      weight="var(--type-weight-regular)"
    />
    <Specimen
      x={265}
      family="var(--type-family-heading)"
      weight="var(--type-weight-medium)"
    />
    <line
      x1={-100}
      x2={400}
      y1={BASELINE}
      y2={BASELINE}
      stroke={PAINT.accent}
      style={TAB_UNDERLINE}
    />
  </HeroDrawing>
);

/** A speech bubble: a card with a tail, text drawn as soft bars. */
const Bubble = ({ x, y, w, h, accent = false, lines = 2 }) => (
  <g>
    <CardBox x={x} y={y} w={w} h={h} accent={accent} />
    {Array.from({ length: lines }, (_, i) => (
      <SkeletonBar key={i} x={x + 10} y={y + 12 + i * 11} w={w - 20 - (i === lines - 1 ? 24 : 0)} h={5} heading={i === 0} accent={accent && i === 0} />
    ))}
  </g>
);

export const VoiceAndToneHero = () => (
  <HeroDrawing>
    <Bubble x={20} y={20} w={150} h={52} lines={2} />
    <Bubble x={110} y={84} w={170} h={56} accent lines={3} />
  </HeroDrawing>
);

export const LanguageHero = () => (
  <HeroDrawing>
    <CardBox x={50} y={25} w={200} h={110} />
    <SkeletonBar x={66} y={43} w={90} h={6} heading />
    <SkeletonBar x={66} y={60} w={160} h={4} />
    <SkeletonBar x={66} y={72} w={140} h={4} />
    <SkeletonBar x={66} y={84} w={150} h={4} />
    <Rect x={64} y={100} w={70} h={16} fill={PAINT.rowSelected} corner="icon" />
    <SkeletonBar x={72} y={106} w={54} h={4} accent />
  </HeroDrawing>
);

export const MessagesHero = () => (
  <HeroDrawing>
    <CardBox x={60} y={30} w={180} h={96} accent />
    <Rect x={74} y={46} w={14} h={14} fill={PAINT.accent} corner="full" />
    <SkeletonBar x={96} y={48} w={80} h={6} heading />
    <SkeletonBar x={74} y={70} w={150} h={4} />
    <SkeletonBar x={74} y={82} w={120} h={4} />
    <Rect x={74} y={98} w={54} h={16} fill={PAINT.accent} corner="icon" />
  </HeroDrawing>
);
