export type LiveUpdateRecord = {
  index: number;
  label: string;
};

export type LiveUpdate = {
  id: number;
  receivedAt: number;
  payload: LiveUpdateRecord[];
};
