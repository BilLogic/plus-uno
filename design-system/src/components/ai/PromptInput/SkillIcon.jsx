import React from 'react';
import PropTypes from 'prop-types';
import AiIcon, { AI_ICON_NAMES } from '../AiIcon';
import Icon from '../../images-and-icons/Icon';

/** A skill's own icon: an `AiIcon` name, or a Font Awesome Free name. */
const SkillIcon = ({ icon = 'generate' }) => (AI_ICON_NAMES.includes(icon)
    ? <AiIcon name={icon} size={12} />
    : <Icon name={icon} size={12} />);

SkillIcon.propTypes = { icon: PropTypes.string };

export default SkillIcon;
