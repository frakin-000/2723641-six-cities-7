import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';

import type { UserAuth, User, Offer, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import type { CommentResponse, OfferResponse, OfferSummaryResponse, UserResponse } from '../types/api';
import type { SiteData } from '../types/state';
import { adaptComment, adaptOffer, adaptUser, createOfferRequest } from '../adapters';
import { ApiRoute, AppRoute, HttpCode, StoreSlice } from '../const';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  history: History;
};

type ThunkConfig = { extra: Extra; state: { [StoreSlice.SiteData]: SiteData } };

export const ACTION_TYPES = {
  FETCH_OFFERS: 'offers/fetch',
  FETCH_OFFER: 'offer/fetch',
  POST_OFFER: 'offer/post-offer',
  EDIT_OFFER: 'offer/edit-offer',
  DELETE_OFFER: 'offer/delete-offer',
  FETCH_FAVORITE_OFFERS: 'offers/fetch-favorite',
  FETCH_PREMIUM_OFFERS: 'offers/fetch-premium',
  FETCH_COMMENTS: 'offer/fetch-comments',
  POST_COMMENT: 'offer/post-comment',
  POST_FAVORITE: 'offer/post-favorite',
  LOGIN_USER: 'user/login',
  LOGOUT_USER: 'user/logout',
  FETCH_USER_STATUS: 'user/fetch-status',
  REGISTER_USER: 'user/register',
};

const getOffer = async (api: AxiosInstance, id: string): Promise<Offer> => {
  const { data } = await api.get<OfferResponse>(`${ApiRoute.Offers}/${id}`);
  return adaptOffer(data);
};

const getOffers = async (api: AxiosInstance, route: string): Promise<Offer[]> => {
  const { data } = await api.get<OfferSummaryResponse[]>(route);
  return Promise.all(data.map(({ id }) => getOffer(api, id)));
};

const getUser = async (api: AxiosInstance): Promise<User> => {
  const { data } = await api.get<UserResponse>(ApiRoute.Status);
  return adaptUser(data);
};

export const fetchOffers = createAsyncThunk<Offer[], undefined, ThunkConfig>(
  ACTION_TYPES.FETCH_OFFERS,
  async (_, { extra }) => getOffers(extra.api, ApiRoute.Offers)
);

export const fetchFavoriteOffers = createAsyncThunk<Offer[], undefined, ThunkConfig>(
  ACTION_TYPES.FETCH_FAVORITE_OFFERS,
  async (_, { extra }) => Token.get() ? getOffers(extra.api, ApiRoute.Favorite) : []
);

export const fetchOffer = createAsyncThunk<Offer, Offer['id'], ThunkConfig>(
  ACTION_TYPES.FETCH_OFFER,
  async (id, { extra, getState, requestId }) => {
    try {
      return await getOffer(extra.api, id);
    } catch (error) {
      const { pathname } = extra.history.location;
      const offerPath = `${AppRoute.Property}/${id}`;
      const currentPath = pathname.replace(/\/+$/, '');
      const isCurrentPage = currentPath === offerPath || currentPath === `${offerPath}${AppRoute.Edit}`;
      const isCurrentRequest = getState()[StoreSlice.SiteData].offerRequestId === requestId;
      if ((error as AxiosError).response?.status === HttpCode.NotFound && isCurrentPage && isCurrentRequest) {
        extra.history.push(AppRoute.NotFound);
      }
      throw error;
    }
  }
);

export const postOffer = createAsyncThunk<void, NewOffer, ThunkConfig>(
  ACTION_TYPES.POST_OFFER,
  async (newOffer, { extra, dispatch }) => {
    const { data } = await extra.api.post<OfferResponse>(ApiRoute.Offers, createOfferRequest(newOffer));
    dispatch(fetchOffers());
    extra.history.push(`${AppRoute.Property}/${data.id}`);
  }
);

export const editOffer = createAsyncThunk<void, Offer, ThunkConfig>(
  ACTION_TYPES.EDIT_OFFER,
  async (offer, { extra, dispatch }) => {
    const { data } = await extra.api.put<OfferResponse>(`${ApiRoute.Offers}/${offer.id}`, createOfferRequest(offer));
    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    extra.history.push(`${AppRoute.Property}/${data.id}`);
  }
);

export const deleteOffer = createAsyncThunk<void, string, ThunkConfig>(
  ACTION_TYPES.DELETE_OFFER,
  async (id, { extra, dispatch }) => {
    await extra.api.delete(`${ApiRoute.Offers}/${id}`);
    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    extra.history.push(AppRoute.Root);
  }
);

export const fetchPremiumOffers = createAsyncThunk<Offer[], string, ThunkConfig>(
  ACTION_TYPES.FETCH_PREMIUM_OFFERS,
  async (cityName, { extra }) => getOffers(extra.api, `${ApiRoute.Premium}/${encodeURIComponent(cityName)}`)
);

export const fetchComments = createAsyncThunk<Comment[], Offer['id'], ThunkConfig>(
  ACTION_TYPES.FETCH_COMMENTS,
  async (id, { extra }) => {
    const { data } = await extra.api.get<CommentResponse[]>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`);
    return data.map(adaptComment);
  }
);

export const fetchUserStatus = createAsyncThunk<User, undefined, ThunkConfig>(
  ACTION_TYPES.FETCH_USER_STATUS,
  async (_, { extra, rejectWithValue }) => {
    if (!Token.get()) {
      return rejectWithValue('Необходима авторизация');
    }
    return getUser(extra.api);
  }
);

export const loginUser = createAsyncThunk<User, UserAuth, ThunkConfig>(
  ACTION_TYPES.LOGIN_USER,
  async (credentials, { extra, dispatch }) => {
    const { data } = await extra.api.post<{ token: string }>(ApiRoute.Login, credentials);
    Token.save(data.token);
    const user = await getUser(extra.api);
    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    extra.history.push(AppRoute.Root);
    return user;
  }
);

export const logoutUser = createAsyncThunk<void, undefined, ThunkConfig>(
  ACTION_TYPES.LOGOUT_USER,
  async (_, { extra }) => {
    await extra.api.delete(ApiRoute.Logout);
    Token.drop();
    extra.history.push(AppRoute.Root);
  }
);

export const registerUser = createAsyncThunk<void, UserRegister, ThunkConfig>(
  ACTION_TYPES.REGISTER_USER,
  async ({ email, password, name, avatar, isPro }, { extra }) => {
    const { api, history } = extra;
    await api.post<UserResponse>(ApiRoute.Register, {
      email, password, name, type: isPro ? 'pro' : 'regular',
    });

    if (avatar) {
      const { data } = await api.post<{ token: string }>(ApiRoute.Login, { email, password });
      const headers = { Authorization: `Bearer ${data.token}` };
      try {
        const payload = new FormData();
        payload.append('avatar', avatar);
        await api.post(ApiRoute.Avatar, payload, { headers });
      } finally {
        await api.delete(ApiRoute.Logout, { headers });
      }
    }

    history.push(AppRoute.Login);
  }
);

export const postComment = createAsyncThunk<{ comments: Comment[]; offer: Offer }, CommentAuth, ThunkConfig>(
  ACTION_TYPES.POST_COMMENT,
  async ({ id, comment, rating }, { extra, dispatch }) => {
    await extra.api.post<CommentResponse>(
      `${ApiRoute.Offers}/${id}${ApiRoute.Comments}`, { text: comment, rating }
    );
    const [offer, response] = await Promise.all([
      getOffer(extra.api, id),
      extra.api.get<CommentResponse[]>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`),
    ]);
    dispatch(fetchOffers());
    return { comments: response.data.map(adaptComment), offer };
  }
);

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, ThunkConfig>(
  ACTION_TYPES.POST_FAVORITE,
  async ({ id, status }, { extra }) => {
    try {
      const { data } = await extra.api.post<OfferResponse>(`${ApiRoute.Offers}/${id}/favorite/${status}`);
      return adaptOffer(data);
    } catch (error) {
      if ((error as AxiosError).response?.status === HttpCode.NoAuth) {
        extra.history.push(AppRoute.Login);
      }
      throw error;
    }
  }
);
