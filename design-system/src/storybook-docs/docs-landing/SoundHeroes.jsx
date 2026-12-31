import React from "react";
import { PAINT, HAIRLINE } from "../illustrations/paint.js";
import { CardBox, Rect, SkeletonBar } from "../illustrations/primitives.jsx";
import { Waveform } from "../illustrations/shapes.jsx";
import { chime, doubleChime, swell, tap } from "../illustrations/shapes-geometry.js";
import { HeroDrawing } from "./HeroDrawing.jsx";

/**
 * The Sound heroes: stills, never played. A sound is a waveform, loud where it
 * is struck and fading after; the one accent (brand bold) marks the sound the
 * page is about, and the rest are neutral. Text is skeleton bars. Coordinates are
 * kit units (1 = 2px) from the stage's corner; the waveform is the kit's own shape.
 */

/** The round play button on a sound row: a ring and a triangle, filled when it plays. */
const PlayButton = ({ cx, cy, on }) => (
  <g data-play={on ? "on" : "off"}>
    <circle cx={cx} cy={cy} r={9} fill={on ? PAINT.accent : PAINT.cardSurface} stroke={on ? undefined : PAINT.illustrationEdge} style={HAIRLINE} />
    <path d={`M${cx - 2.5} ${cy - 4} L${cx + 4} ${cy} L${cx - 2.5} ${cy + 4} Z`} fill={on ? PAINT.buttonPrimaryText : PAINT.annotation} />
  </g>
);

/** A run of events along one line; only three of them make a sound. */
const EVENTS = [
  [0.04, 0],
  [0.12, 0],
  [0.2, 1],
  [0.3, 0],
  [0.38, 0],
  [0.47, 0],
  [0.55, 2],
  [0.64, 0],
  [0.72, 0],
  [0.8, 0],
  [0.9, 1],
];

export const WhenToPlayHero = () => (
  <HeroDrawing>
    <line x1={-70} x2={370} y1={105} y2={105} stroke={PAINT.axis} style={HAIRLINE} />
    {EVENTS.map(([t, kind]) => {
      const x = -70 + 440 * t;
      const sounds = kind > 0;
      const hit = kind === 2;
      return (
        <g key={t} data-event={sounds ? "sound" : "silent"}>
          {sounds && <Waveform x={x - 20} y={0} w={45} h={60} n={10} envelope={hit ? doubleChime : chime} accent={hit} tone={PAINT.annotation} />}
          <circle
            cx={x}
            cy={105}
            r={4}
            fill={sounds ? (hit ? PAINT.accent : PAINT.annotation) : PAINT.frameSunken}
            stroke={sounds ? undefined : PAINT.annotation}
            style={HAIRLINE}
          />
        </g>
      );
    })}
  </HeroDrawing>
);

/** The library as a list: play, waveform, name; one sound playing. */
export const SoundsHero = () => {
  const x = -20;
  const w = 340;
  const envelopes = [tap, chime, doubleChime, swell];
  return (
    <HeroDrawing>
      <CardBox x={x} y={-3} w={w} h={166} />
      {envelopes.map((envelope, i) => {
        const top = -3 + 11 + i * 37;
        const cy = top + 18.5;
        const on = i === 2;
        return (
          <g key={i} data-sound={on ? "playing" : "idle"}>
            {on && (
              <>
                <Rect x={x + 4} y={top + 2} w={w - 8} h={33} fill={PAINT.accent} corner="shape" opacity={0.1} />
                <Rect x={x + 4} y={top + 2} w={w - 8} h={33} stroke={PAINT.accent} corner="shape" />
              </>
            )}
            <PlayButton cx={x + 23} cy={cy} on={on} />
            <SkeletonBar x={x + 42} y={cy - 2} w={60} h={4} />
            <Waveform x={x + 125} y={cy - 14} w={198} h={28} n={36} envelope={envelope} accent={on} tone={PAINT.annotation} />
            {(i === 0 || i === 2) && <line x1={x + 12} x2={x + w - 12} y1={top + 37} y2={top + 37} stroke={PAINT.axis} style={HAIRLINE} />}
          </g>
        );
      })}
    </HeroDrawing>
  );
};
