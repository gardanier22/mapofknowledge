// The slice of a Place that the map needs, passed from server to browser.
export type MapPlace = {
  code: string;
  name: string;
  type: string;
  sovereignCode: string | null;
};

// Entry counts by place code, e.g. { MEX: 4, JPN: 1 }.
export type EntryCounts = Record<string, number>;
