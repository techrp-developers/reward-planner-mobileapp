/** Root of every employee-offers query; removed when the session ends. */
export const EMPLOYEE_OFFERS_QUERY_ROOT = ['employee-offers'] as const;

export const employeeOffersUserKey = (userId: number | null) =>
  [...EMPLOYEE_OFFERS_QUERY_ROOT, userId] as const;

export const employeeOffersKey = (userId: number | null, placement: string) =>
  [...employeeOffersUserKey(userId), placement] as const;
