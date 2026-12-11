import { StoreSlice } from '../../const';
import type { State } from '../../types/state';
import type { City, SortName } from '../../types/types';

export const getCity = ({ [StoreSlice.SiteProcess]: siteProcess }: State): City => siteProcess.city;
export const getSorting = ({ [StoreSlice.SiteProcess]: siteProcess }: State): SortName => siteProcess.sorting;
