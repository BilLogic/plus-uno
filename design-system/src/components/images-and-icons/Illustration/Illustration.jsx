import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import './Illustration.scss';
import { CHARACTER_GEOMETRY } from './characters';

import dotBody from '@/assets/images/illustrations/body-dot.png';
import approximatelyEqualBody from '@/assets/images/illustrations/body-approximately-equal.png';
import rootBody from '@/assets/images/illustrations/body-root.png';
import allBody from '@/assets/images/illustrations/body-all.png';
import piBody from '@/assets/images/illustrations/body-pi.png';
import equalBody from '@/assets/images/illustrations/body-equal.png';
import dividerBody from '@/assets/images/illustrations/body-divider.png';

import generatingTrustScene from '@/assets/images/illustrations/scenes/generating-trust.svg';
import determiningWhatStudentsKnowScene from '@/assets/images/illustrations/scenes/determining-what-students-know.svg';
import promptingStudentsToExplainScene from '@/assets/images/illustrations/scenes/prompting-students-to-explain.svg';
import continueBannerScene from '@/assets/images/illustrations/scenes/continue-banner.svg';
import allCaughtUpScene from '@/assets/images/illustrations/scenes/all-caught-up.svg';
import couldntLoadScene from '@/assets/images/illustrations/scenes/couldnt-load.svg';
import noStudentsYetScene from '@/assets/images/illustrations/scenes/no-students-yet.svg';
import couldntLoadObjectScene from '@/assets/images/illustrations/scenes/couldnt-load-object.svg';
import noStudentsYetObjectScene from '@/assets/images/illustrations/scenes/no-students-yet-object.svg';
import firstSignInScene from '@/assets/images/illustrations/scenes/first-sign-in.webp';
import moduleCompleteScene from '@/assets/images/illustrations/scenes/module-complete.webp';
import certifiedScene from '@/assets/images/illustrations/scenes/certified.webp';
import noAccessScene from '@/assets/images/illustrations/scenes/no-access.webp';
import noMatchesScene from '@/assets/images/illustrations/scenes/no-matches.webp';
import whatAGoalIsScene from '@/assets/images/illustrations/scenes/what-a-goal-is.webp';

/**
 * One of the PLUS illustration characters: a textured body with a face, arms
 * and legs drawn in line work.
 *
 * The seven characters are math characters, for the small slots (under 160) that
 * a scene would not read in. The body takes its color from a token and the line work from
 * `--ds-icon-subtle`, so a character follows every color and contrast mode.
 *
 * The body's stipple texture is a mask: a small picture of where the texture
 * is, filled with the token color. The line work is inline SVG.
 */

/** The seven math characters. */
export const MATH_CHARACTERS = ['dot', 'approximately-equal', 'root', 'all', 'pi', 'equal', 'divider'];

export const ILLUSTRATION_CHARACTERS = [...MATH_CHARACTERS];

/** The sizes the Figma Docs name. Any number of pixels also works. */
export const ILLUSTRATION_SIZES = [48, 96, 160, 240];

const BODY_MASKS = {
    dot: dotBody,
    'approximately-equal': approximatelyEqualBody,
    root: rootBody,
    all: allBody,
    pi: piBody,
    equal: equalBody,
    divider: dividerBody,
};

/**
 * The scenes: drawn moments of online tutoring, traced to SVG from the approved
 * drawings. A scene is a whole picture with its own colors; only the soft blob
 * behind an empty or error scene takes a token. Scenes are for a full view a
 * person meets once (a page-level empty or error state, a cover); below 160 a
 * scene stops reading, so small slots keep the characters.
 */
const SCENES = {
    'generating-trust': generatingTrustScene,
    'determining-what-students-know': determiningWhatStudentsKnowScene,
    'prompting-students-to-explain': promptingStudentsToExplainScene,
    'continue-banner': continueBannerScene,
    'all-caught-up': allCaughtUpScene,
    'couldnt-load': couldntLoadScene,
    'no-students-yet': noStudentsYetScene,
    'couldnt-load-object': couldntLoadObjectScene,
    'no-students-yet-object': noStudentsYetObjectScene,
    // Approved drawings given a second job: the same art under the name of the moment it now serves.
    'goal-met': promptingStudentsToExplainScene,
    connected: couldntLoadObjectScene,
    'add-students': noStudentsYetObjectScene,
};

/**
 * Raster scenes: newer drawings shipped as transparent webp, not traced. They
 * carry no blob, so nothing in them needs a token, and they show as an image.
 */
const RASTER_SCENES = {
    'first-sign-in': firstSignInScene,
    'module-complete': moduleCompleteScene,
    certified: certifiedScene,
    'no-access': noAccessScene,
    'no-matches': noMatchesScene,
    'what-a-goal-is': whatAGoalIsScene,
};

export const ILLUSTRATION_SCENES = [...Object.keys(SCENES), ...Object.keys(RASTER_SCENES)];

/** Each scene's markup once fetched, shared by every instance on the page. */
const sceneMarkup = new Map();

/**
 * A scene is drawn inline, not as an `<img>`: an image is its own document and
 * cannot read the page's tokens, so the blob would keep its light fallback in
 * Dark. Until the markup arrives the same file shows as an image.
 */
const SceneArt = ({ src }) => {
    const [markup, setMarkup] = useState(() => {
        const cached = sceneMarkup.get(src);
        return typeof cached === 'string' ? cached : undefined;
    });
    useEffect(() => {
        if (markup) return undefined;
        let live = true;
        const pending = sceneMarkup.get(src) || fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status)));
        sceneMarkup.set(src, pending);
        Promise.resolve(pending).then((text) => {
            sceneMarkup.set(src, text);
            if (live) setMarkup(text);
        }, () => sceneMarkup.delete(src));
        return () => { live = false; };
    }, [src, markup]);
    if (typeof markup === 'string') {
        // Our own traced file, never user content.
        return <span className="plus-illustration__scene" dangerouslySetInnerHTML={{ __html: markup }} />;
    }
    return <img className="plus-illustration__scene" src={src} alt="" />;
};

SceneArt.propTypes = { src: PropTypes.string.isRequired };

/** A position in the 1000 frame as a percentage of the frame. */
const pct = (units) => `${units / 10}%`;

/** One of the PLUS illustration characters: a textured body with a face, arms and legs in line work. It is decorative unless given a `title`. */
export const Illustration = ({
    character = 'dot',
    scene,
    size = 96,
    title,
    className = '',
    style,
    ...rest
}) => {
    // Decorative by default: a picture sits beside words that already say
    // what the page is about. With a title it is one image with that name.
    const a11y = title
        ? { role: 'img', 'aria-label': title }
        : { 'aria-hidden': 'true' };

    // The frame's width; a character's height follows it, a scene's comes from its own proportions.
    const inlineSize = `${size}px`;

    if (scene) {
        const raster = RASTER_SCENES[scene];
        const src = raster || SCENES[scene];
        if (!src) return null;
        return (
            <span
                className={['plus-illustration', 'plus-illustration--scene', className].filter(Boolean).join(' ')}
                style={{ inlineSize, ...style }}
                data-scene={scene}
                {...rest}
                {...a11y}
            >
                {raster
                    ? <img className="plus-illustration__scene" src={raster} alt="" />
                    : <SceneArt src={src} />}
            </span>
        );
    }

    const geometry = CHARACTER_GEOMETRY[character];
    if (!geometry) return null;

    const [frameX, frameY] = geometry.frame;
    const [width, height] = geometry.viewBox;
    const [bodyX, bodyY] = geometry.body;
    const mask = `url(${BODY_MASKS[character]})`;

    const classes = ['plus-illustration', `plus-illustration--${character}`, className]
        .filter(Boolean)
        .join(' ');

    // Height follows width through aspect-ratio rather than a fixed blockSize, so a
    // caller that caps the width (a choice tile's slot) keeps the frame square.
    return (
        <span
            className={classes}
            style={{ inlineSize, aspectRatio: '1 / 1', ...style }}
            data-character={character}
            {...rest}
            {...a11y}
        >
            <span
                className="plus-illustration__body"
                style={{
                    left: pct(bodyX),
                    top: pct(bodyY),
                    maskImage: mask,
                    WebkitMaskImage: mask,
                }}
            />
            <svg
                className="plus-illustration__lines"
                viewBox={`0 0 ${width} ${height}`}
                style={{
                    left: pct(-frameX),
                    top: pct(-frameY),
                    width: pct(width),
                    height: pct(height),
                }}
                aria-hidden="true"
                focusable="false"
            >
                {/* A fixed list that never reorders, so the index is a stable key. */}
                {geometry.lines.map((d, i) => (
                    <path key={i} d={d} />
                ))}
            </svg>
        </span>
    );
};

Illustration.propTypes = {
    /** Which math character. */
    character: PropTypes.oneOf(ILLUSTRATION_CHARACTERS),
    /** A scene instead of a character: a drawn moment of online tutoring, for a full view met once. Takes precedence over `character`. */
    scene: PropTypes.oneOf(ILLUSTRATION_SCENES),
    /** The frame's width and height in pixels: 48, 96, 160 or 240, or any number. Limbs reach past it. A scene takes this width and its own height; use 160 or 240. */
    size: PropTypes.number,
    /** Makes the character an image with this name. Without it the character is decorative and hidden. */
    title: PropTypes.string,
    /** Extra class names added to the character's frame element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the frame element. They are applied after its width and height, so they can override `size`. */
    style: PropTypes.object,
};

export default Illustration;
