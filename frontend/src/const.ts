import type { Offer, Location, CityName, SortName } from './types/types';

export const CITIES = [
  'Paris',
  'Cologne',
  'Brussels',
  'Amsterdam',
  'Hamburg',
  'Dusseldorf',
] as const;
export const TYPES = ['apartment', 'room', 'house', 'hotel'] as const;
export const GOODS = [
  'Breakfast',
  'Air conditioning',
  'Laptop friendly workspace',
  'Baby seat',
  'Washer',
  'Towels',
  'Fridge',
];

export const STARS_COUNT = 5;
export const MAX_PERCENT_STARS_WIDTH = 100;

export const URL_MARKER_DEFAULT = 'img/pin.svg';
export const URL_MARKER_CURRENT = 'img/pin-active.svg';
export const ZOOM = 13;
export const MARKER_OPTIONS = {
  iconSize: [40, 40] as [number, number],
  iconAnchor: [20, 40] as [number, number],
};

export const OFFER_LIMITS = {
  title: { min: 10, max: 100 },
  description: { min: 20, max: 1024 },
  imageCount: 6,
  bedrooms: { min: 1, max: 8 },
  maxAdults: { min: 1, max: 10 },
  price: { min: 100, max: 100000 },
} as const;

export const REGISTRATION_LIMITS = {
  name: { min: 1, max: 15 },
  password: { min: 6, max: 12 },
  avatarSize: 2 * 1024 * 1024,
} as const;
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png'];

export const MAX_COMMENTS = 50;
export const MIN_COMMENT_LENGTH = 5;
export const MAX_COMMENT_LENGTH = 1024;


export enum AppRoute {
  Root = '/',
  Login = '/login',
  Register = '/register',
  Favorites = '/favorites',
  Property = '/offer',
  Add = '/add',
  Edit = '/edit',
  NotFound = '/404',
}

export enum ApiRoute {
  Offers = '/offers',
  Login = '/users/login',
  Logout = '/users/logout',
  Register = '/users',
  Status = '/users/status',
  Avatar = '/users/avatar',
  Comments = '/comments',
  Favorite = '/offers/favorites',
  Premium = '/offers/premium',
}

export enum AuthorizationStatus {
  Auth = 'AUTH',
  NoAuth = 'NO_AUTH',
  Unknown = 'UNKNOWN',
}

export enum Sorting {
  Popular = 'Popular',
  PriceIncrease = 'Price: low to high',
  PriceDecrease = 'Price: high to low',
  TopRated = 'Top rated first',
}

export enum StoreSlice {
  SiteData = 'SITE_DATA',
  SiteProcess = 'SITE_PROCESS',
  UserProcess = 'USER_PROCESS',
}

export enum HttpCode {
  NotFound = 404,
  NoAuth = 401,
}

export enum SubmitStatus {
  Still = 'STILL',
  Pending = 'PENDING',
  Fullfilled = 'FULLFILLED',
  Rejected = 'REJECTED',
}

export const COMPARATORS: {
  [key in SortName]: (a: Offer, b: Offer) => number;
} = {
  Popular: () => 0,
  PriceIncrease: (a, b) => a.price - b.price,
  PriceDecrease: (a, b) => b.price - a.price,
  TopRated: (a, b) => b.rating - a.rating,
};

export const CITY_LOCATIONS: { [key in CityName]: Location } = {
  Paris: {
    latitude: 48.85661,
    longitude: 2.351499,
  },
  Cologne: {
    latitude: 50.938361,
    longitude: 6.959974,
  },
  Brussels: {
    latitude: 50.846557,
    longitude: 4.351697,
  },
  Amsterdam: {
    latitude: 52.370216,
    longitude: 4.895168,
  },
  Hamburg: {
    latitude: 53.550341,
    longitude: 10.000654,
  },
  Dusseldorf: {
    latitude: 51.225402,
    longitude: 6.776314,
  },
};
