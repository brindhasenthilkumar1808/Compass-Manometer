export const LEVEL_ONE = Object.freeze({
  id: 1,
  title: "First Soundings",
  timeLimit: 150,
  tolerance: 3,
  waves: [
    { left: 72, right: 26, needle: 1.1 },
    { left: 29, right: 77, needle: 2.2 },
    { left: 84, right: 36, needle: 1.2 },
  ],
});

export const LEVEL_TWO = Object.freeze({
  id: 2,
  title: "Twin Currents",
  timeLimit: 118,
  tolerance: 2,
  waves: [
    {
      targets: [
        { id: "B", left: 86, right: 28, needle: 1.7, x: 365, y: 170 },
        { id: "C", left: 24, right: 82, needle: 1.3, x: 690, y: 170 },
      ],
    },
    {
      targets: [
        { id: "B", left: 34, right: 77, needle: 2.4, x: 365, y: 170 },
        { id: "C", left: 91, right: 29, needle: 0.9, x: 690, y: 170 },
      ],
    },
  ],
});
