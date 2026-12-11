import type { City, Location, Type } from './types';

export type UserResponse = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  type: 'regular' | 'pro';
};

export type OfferSummaryResponse = {
  id: string;
  title: string;
  publicationDate: string;
  city: City;
  previewImage: string;
  isPremium: boolean;
  isFavorite: boolean;
  rating: number;
  housingType: Type;
  rentPrice: number;
  commentCount: number;
};

export type OfferResponse = OfferSummaryResponse & {
  description: string;
  images: string[];
  roomCount: number;
  guestCount: number;
  amenities: string[];
  author: UserResponse;
  location: Location;
};

export type CommentResponse = {
  id: string;
  text: string;
  publicationDate: string;
  rating: number;
  author: UserResponse;
};

export type OfferRequest = {
  title: string;
  description: string;
  publicationDate: string;
  city: City;
  previewImage: string;
  images: string[];
  isPremium: boolean;
  housingType: Type;
  roomCount: number;
  guestCount: number;
  rentPrice: number;
  amenities: string[];
  location: Location;
};
