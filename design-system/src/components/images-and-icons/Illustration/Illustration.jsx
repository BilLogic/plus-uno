import React from 'react';
import PropTypes from 'prop-types';
import './Illustration.scss';

import allCaughtUpScene from '@/assets/images/illustrations/scenes/all-caught-up.webp';
import couldntLoadScene from '@/assets/images/illustrations/scenes/couldnt-load.webp';
import noStudentsYetScene from '@/assets/images/illustrations/scenes/no-students-yet.webp';
import noStudentsYetObjectScene from '@/assets/images/illustrations/scenes/no-students-yet-object.webp';
import firstSignInScene from '@/assets/images/illustrations/scenes/first-sign-in.webp';
import moduleCompleteScene from '@/assets/images/illustrations/scenes/module-complete.webp';
import certifiedScene from '@/assets/images/illustrations/scenes/certified.webp';
import noAccessScene from '@/assets/images/illustrations/scenes/no-access.webp';
import noMatchesScene from '@/assets/images/illustrations/scenes/no-matches.webp';
import whatAGoalIsScene from '@/assets/images/illustrations/scenes/what-a-goal-is.webp';
import demoSupervisorScene from '@/assets/images/illustrations/scenes/demo-supervisor.webp';
import demoTutorScene from '@/assets/images/illustrations/scenes/demo-tutor.webp';

/**
 * A PLUS illustration scene: a drawn moment of online tutoring, shipped as a
 * whole picture with its own colors. Scenes are for a full view a person meets
 * once (a page-level empty or error state, a cover) or a card or notice that
 * names one moment; below 160 a scene stops reading, so small slots take an icon.
 */

/** The sizes the Figma Docs name. Any number of pixels also works. */
export const ILLUSTRATION_SIZES = [160, 240];

/**
 * The scenes: drawings shipped as transparent webp. A scene is a whole picture
 * with its own colors, so nothing inside it can take a token.
 */
const SCENES = {
    'first-sign-in': firstSignInScene,
    'module-complete': moduleCompleteScene,
    certified: certifiedScene,
    'no-access': noAccessScene,
    'no-matches': noMatchesScene,
    'what-a-goal-is': whatAGoalIsScene,
    'demo-supervisor': demoSupervisorScene,
    'demo-tutor': demoTutorScene,
    'all-caught-up': allCaughtUpScene,
    'couldnt-load': couldntLoadScene,
    'no-students-yet': noStudentsYetScene,
    'no-students-yet-object': noStudentsYetObjectScene,
    // The same art under the name of the moment it serves.
    'add-students': noStudentsYetObjectScene,
};

/**
 * The empty and error scenes keep the soft shape behind them. It is
 * drawn here, not in the picture, so it takes the token and follows Dark.
 */
const BLOB_SCENES = new Set([
    'all-caught-up',
    'couldnt-load',
    'no-students-yet',
    'no-students-yet-object',
    'add-students',
]);

const Blob = () => (
    <svg className="plus-illustration__blob" viewBox="0 47 800 706" aria-hidden="true" focusable="false">
        <path d="M398 52c86-8 143 33 205 71 70 43 137 98 139 190 2 71-31 112-24 184 8 86-37 158-128 172-68 11-119-22-193-18-83 5-152 46-226 9-71-35-79-103-98-178-17-68-48-118-27-190 24-83 99-104 162-153 57-44 112-80 190-87Z" />
    </svg>
);

export const ILLUSTRATION_SCENES = Object.keys(SCENES);

/** One PLUS illustration scene: a drawn moment of online tutoring. It is decorative unless given a `title`. */
export const Illustration = ({
    scene,
    size = 240,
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

    const src = SCENES[scene];
    if (!src) return null;
    return (
        <span
            className={['plus-illustration', className].filter(Boolean).join(' ')}
            style={{ inlineSize: `${size}px`, ...style }}
            data-scene={scene}
            {...rest}
            {...a11y}
        >
            {BLOB_SCENES.has(scene) && <Blob />}
            <img className="plus-illustration__scene" src={src} alt="" />
        </span>
    );
};

Illustration.propTypes = {
    /** Which scene: a drawn moment of online tutoring, for a full view met once or one card or notice. */
    scene: PropTypes.oneOf(ILLUSTRATION_SCENES).isRequired,
    /** The picture's width in pixels, 160 or 240; its height follows its own proportions. */
    size: PropTypes.number,
    /** Makes the scene an image with this name. Without it the scene is decorative and hidden. */
    title: PropTypes.string,
    /** Extra class names added to the scene's frame element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the frame element. They are applied after its width, so they can override `size`. */
    style: PropTypes.object,
};

export default Illustration;
