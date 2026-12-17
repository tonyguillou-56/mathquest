import { MascotAvatar, type MascotAvatarProps } from './MascotAvatar';

export type RedPandaMascotProps = MascotAvatarProps;

export function RedPandaMascot({
  species = 'red-panda',
  mood = 'idle',
  accessory = 'none',
  size = 'md',
  className = '',
}: RedPandaMascotProps) {
  return (
    <MascotAvatar
      species={species}
      mood={mood}
      accessory={accessory}
      size={size}
      className={className}
    />
  );
}
