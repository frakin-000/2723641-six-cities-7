import { createSlice } from '@reduxjs/toolkit';

import type { SiteData } from '../../types/state';
import type { Offer } from '../../types/types';
import { MAX_COMMENTS, StoreSlice, SubmitStatus } from '../../const';
import { fetchOffers, fetchOffer, fetchPremiumOffers, fetchComments, postComment, postFavorite, fetchFavoriteOffers, fetchUserStatus, logoutUser } from '../action';

const INITIAL_STATE: SiteData = {
  offers: [],
  isOffersLoading: false,
  offer: null,
  isOfferLoading: false,
  favoriteOffers: [],
  isFavoriteOffersLoading: false,
  premiumOffers: [],
  comments: [],
  commentStatus: SubmitStatus.Still,
  favoriteMutationRequestIds: {},
  favoriteChanges: {},
  favoriteRevisions: { current: 0, offers: 0, favorites: 0, offer: 0, premium: 0, comment: 0 },
};

const applyFavoriteChange = (state: SiteData, offer: Offer, revision: number): Offer => {
  const change = state.favoriteChanges[offer.id];
  return change && change.revision > revision ? { ...offer, isFavorite: change.offer.isFavorite } : offer;
};

const mergeFavoriteOffers = (state: SiteData, offers: Offer[]): Offer[] => {
  const favorites = new Map(offers.map((offer) => [offer.id, offer]));
  Object.values(state.favoriteChanges).forEach((change) => {
    if (change.revision <= state.favoriteRevisions.favorites) {
      return;
    }
    const { offer } = change;
    if (offer.isFavorite) {
      favorites.set(offer.id, { ...(favorites.get(offer.id) ?? offer), isFavorite: true });
    } else {
      favorites.delete(offer.id);
    }
  });
  return Array.from(favorites.values()).filter((offer) => offer.isFavorite);
};

const clearPrivateData = (state: SiteData): void => {
  state.favoriteOffers = [];
  state.offers.forEach((offer) => { offer.isFavorite = false; });
  state.premiumOffers.forEach((offer) => { offer.isFavorite = false; });
  if (state.offer) {
    state.offer.isFavorite = false;
  }
  state.offersRequestId = undefined;
  state.favoriteRequestId = undefined;
  state.offerRequestId = undefined;
  state.premiumRequestId = undefined;
  state.favoriteMutationRequestIds = {};
  state.favoriteChanges = {};
  state.favoriteRevisions = { ...INITIAL_STATE.favoriteRevisions };
  state.commentRequestId = undefined;
  state.commentStatus = SubmitStatus.Still;
  state.isOffersLoading = false;
  state.isOfferLoading = false;
  state.isFavoriteOffersLoading = false;
};

export const siteData = createSlice({
  name: StoreSlice.SiteData,
  initialState: INITIAL_STATE,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOffers.pending, (state, action) => {
        state.offersRequestId = action.meta.requestId;
        state.favoriteRevisions.offers = state.favoriteRevisions.current;
        state.isOffersLoading = true;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        if (state.offersRequestId !== action.meta.requestId) {
          return;
        }
        state.offers = action.payload.map((offer) => applyFavoriteChange(state, offer, state.favoriteRevisions.offers));
        state.isOffersLoading = false;
      })
      .addCase(fetchOffers.rejected, (state, action) => {
        if (state.offersRequestId === action.meta.requestId) {
          state.isOffersLoading = false;
        }
      })
      .addCase(fetchFavoriteOffers.pending, (state, action) => {
        state.favoriteRequestId = action.meta.requestId;
        state.favoriteRevisions.favorites = state.favoriteRevisions.current;
        state.isFavoriteOffersLoading = true;
      })
      .addCase(fetchFavoriteOffers.fulfilled, (state, action) => {
        if (state.favoriteRequestId !== action.meta.requestId) {
          return;
        }
        state.favoriteOffers = mergeFavoriteOffers(state, action.payload);
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.rejected, (state, action) => {
        if (state.favoriteRequestId === action.meta.requestId) {
          state.isFavoriteOffersLoading = false;
        }
      })
      .addCase(fetchOffer.pending, (state, action) => {
        state.offerRequestId = action.meta.requestId;
        state.favoriteRevisions.offer = state.favoriteRevisions.current;
        state.offer = null;
        state.comments = [];
        state.commentStatus = SubmitStatus.Still;
        state.commentRequestId = undefined;
        state.commentsRequestId = undefined;
        state.isOfferLoading = true;
      })
      .addCase(fetchOffer.fulfilled, (state, action) => {
        if (state.offerRequestId !== action.meta.requestId) {
          return;
        }
        state.offer = applyFavoriteChange(state, action.payload, state.favoriteRevisions.offer);
        state.isOfferLoading = false;
      })
      .addCase(fetchOffer.rejected, (state, action) => {
        if (state.offerRequestId === action.meta.requestId) {
          state.offer = null;
          state.isOfferLoading = false;
        }
      })
      .addCase(fetchPremiumOffers.pending, (state, action) => {
        state.premiumRequestId = action.meta.requestId;
        state.favoriteRevisions.premium = state.favoriteRevisions.current;
        state.premiumOffers = [];
      })
      .addCase(fetchPremiumOffers.fulfilled, (state, action) => {
        if (state.premiumRequestId === action.meta.requestId) {
          state.premiumOffers = action.payload.map((offer) => applyFavoriteChange(state, offer, state.favoriteRevisions.premium));
        }
      })
      .addCase(fetchComments.pending, (state, action) => {
        state.commentsRequestId = action.meta.requestId;
        state.comments = [];
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        if (state.commentsRequestId === action.meta.requestId) {
          state.comments = action.payload;
        }
      })
      .addCase(postComment.pending, (state, action) => {
        state.commentRequestId = action.meta.requestId;
        state.favoriteRevisions.comment = state.favoriteRevisions.current;
        state.commentStatus = SubmitStatus.Pending;
      })
      .addCase(postComment.fulfilled, (state, action) => {
        if (state.commentRequestId !== action.meta.requestId || state.offer?.id !== action.meta.arg.id) {
          return;
        }
        state.offer = applyFavoriteChange(state, action.payload.offer, state.favoriteRevisions.comment);
        state.commentsRequestId = undefined;
        state.comments = action.payload.comments.slice(0, MAX_COMMENTS);
        state.commentStatus = SubmitStatus.Fullfilled;
      })
      .addCase(postComment.rejected, (state, action) => {
        if (state.commentRequestId === action.meta.requestId) {
          state.commentStatus = SubmitStatus.Rejected;
        }
      })
      .addCase(postFavorite.pending, (state, action) => {
        state.favoriteMutationRequestIds[action.meta.arg.id] = action.meta.requestId;
      })
      .addCase(postFavorite.rejected, (state, action) => {
        if (state.favoriteMutationRequestIds[action.meta.arg.id] === action.meta.requestId) {
          delete state.favoriteMutationRequestIds[action.meta.arg.id];
        }
      })
      .addCase(postFavorite.fulfilled, (state, action) => {
        if (state.favoriteMutationRequestIds[action.meta.arg.id] !== action.meta.requestId) {
          return;
        }
        delete state.favoriteMutationRequestIds[action.meta.arg.id];
        const updatedOffer = action.payload;
        state.favoriteRevisions.current += 1;
        state.favoriteChanges[updatedOffer.id] = { offer: updatedOffer, revision: state.favoriteRevisions.current };
        state.offers = state.offers.map((offer) => offer.id === updatedOffer.id ? updatedOffer : offer);
        state.premiumOffers = state.premiumOffers.map((offer) => offer.id === updatedOffer.id ? updatedOffer : offer);
        if (state.offer?.id === updatedOffer.id) {
          state.offer = updatedOffer;
        }
        state.favoriteOffers = state.favoriteOffers.filter((offer) => offer.id !== updatedOffer.id);
        if (updatedOffer.isFavorite) {
          state.favoriteOffers.push(updatedOffer);
        }
      })
      .addCase(fetchUserStatus.rejected, clearPrivateData)
      .addCase(logoutUser.fulfilled, clearPrivateData);
  },
});
