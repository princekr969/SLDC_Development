export type MainGraphData = {
  time: Date;
  actual: number | null;
  dayAhead: number | null;
  hourAhead: number | null;
  yesterday: number | null;
};

export type MTLFGraphData = {
  time: Date;
  weekAhead: number | null;
};