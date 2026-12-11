import { API_URL } from './api';
import type { CommentResponse, OfferRequest, OfferResponse, UserResponse } from './types/api';
import type { Comment, NewOffer, Offer, User } from './types/types';

export const adaptUser = (user: UserResponse): User => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: new URL(user.avatar, `${API_URL}/`).href,
  isPro: user.type === 'pro',
});

export const adaptOffer = (offer: OfferResponse): Offer => ({
  id: offer.id,
  title: offer.title,
  description: offer.description,
  publicationDate: offer.publicationDate,
  city: offer.city,
  previewImage: offer.previewImage,
  images: offer.images,
  isPremium: offer.isPremium,
  isFavorite: offer.isFavorite,
  rating: offer.rating,
  type: offer.housingType,
  bedrooms: offer.roomCount,
  maxAdults: offer.guestCount,
  price: offer.rentPrice,
  goods: offer.amenities,
  host: adaptUser(offer.author),
  location: offer.location,
  commentCount: offer.commentCount,
});

export const adaptComment = (comment: CommentResponse): Comment => ({
  id: comment.id,
  comment: comment.text,
  date: comment.publicationDate,
  rating: comment.rating,
  user: adaptUser(comment.author),
});

export const createOfferRequest = (offer: NewOffer): OfferRequest => ({
  title: offer.title,
  description: offer.description,
  publicationDate: offer.publicationDate,
  city: offer.city,
  previewImage: offer.previewImage,
  images: offer.images,
  isPremium: offer.isPremium,
  housingType: offer.type,
  roomCount: offer.bedrooms,
  guestCount: offer.maxAdults,
  rentPrice: offer.price,
  amenities: offer.goods,
  location: offer.location,
});
