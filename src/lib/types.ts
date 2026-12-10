// The slice of a Place that the map needs, passed from server to browser.
export type MapPlace = {
  code: string;
  name: string;
  type: string;
  sovereignCode: string | null;
};

// What you've recorded about one place.
export type PlaceStats = {
  entryCount: number;
  lastStudied: string | null; // "YYYY-MM-DD"
  summary: string | null;
};

// Stats by place code, e.g. { MEX: {...}, JPN: {...} }. Places with nothing recorded are absent.
export type StatsByCode = Record<string, PlaceStats>;
