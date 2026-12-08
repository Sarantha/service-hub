// Camera presets for the 3D damage map: unit directions from the orbit
// target. Kept free of three.js imports so the page can render the preset
// buttons before the 3D engine chunk has downloaded.
export const VIEW_PRESETS = [
  { key: 'iso', label: '3/4', dir: [1, 0.5, 1.15], dist: 7.6 },
  { key: 'front', label: 'Front', dir: [1, 0.22, 0], dist: 6.4 },
  { key: 'left', label: 'Left', dir: [0, 0.18, -1], dist: 7.2 },
  { key: 'right', label: 'Right', dir: [0, 0.18, 1], dist: 7.2 },
  { key: 'rear', label: 'Rear', dir: [-1, 0.22, 0], dist: 6.4 },
  { key: 'top', label: 'Top', dir: [0, 1, 0.03], dist: 7.6 },
]
export const ORBIT_TARGET = [0, 0.62, 0]
