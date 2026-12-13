/** Where a screen's data is: shared by the hooks that load a list or a single resource. */
export const LOAD_STATUS = {
  Loading: 'loading',
  Ready: 'ready',
  NotFound: 'notFound',
  Error: 'error',
} as const;

export type LoadStatus = (typeof LOAD_STATUS)[keyof typeof LOAD_STATUS];
