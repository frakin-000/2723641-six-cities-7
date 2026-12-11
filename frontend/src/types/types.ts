import type { CITIES, Sorting, TYPES } from '../const';

export type CityName = typeof CITIES[number];
export type Type = typeof TYPES[number];
export type SortName = keyof typeof Sorting;

export type Location = {
  latitude: number;
  longitude: number;
};

export type City = {
  name: CityName;
  location: Location;
};

export type User = {
  id: string;
  name: string;
  avatarUrl: string;
  isPro: boolean;
  email: string;
};

export type UserAuth = Pick<User, 'email'> & { password: string };
export type CommentAuth = Pick<Comment, 'comment' | 'rating'> & { id: string };
export type FavoriteAuth = { id: string; status: 1 | 0 };
export type UserRegister = Pick<User, 'name' | 'email' | 'isPro'> &
  Pick<UserAuth, 'password'> & { avatar?: File };

export type Comment = {
  id: string;
  comment: string;
  date: string;
  rating: number;
  user: User;
};

export type NewOffer = {
  title: string;
  description: string;
  publicationDate: string;
  city: City;
  previewImage: string;
  images: string[];
  isPremium: boolean;
  type: Type;
  bedrooms: number;
  maxAdults: number;
  price: number;
  goods: string[];
  location: Location;
};

export type Offer = NewOffer & {
  id: string;
  rating: number;
  isFavorite: boolean;
  host: User;
  commentCount: number;
};
