export const CALM = '#3ecf8e', UP = '#f5a524', HIGH = '#ff3b30';

export function moodColour(zoom) {
  return zoom < 40 ? CALM : zoom <= 75 ? UP : HIGH;
}
