// A ui-sdk component with a PLUS twin. In a file of its own: importing ui-sdk turns `ds/no-raw-control` off for the file.
import { Toggle } from '@ui-sdk/react/toggle';

export const Mute = ({ isSoundOn, onMute }) => <Toggle pressed={!isSoundOn} onPressedChange={onMute}>Mute</Toggle>;
