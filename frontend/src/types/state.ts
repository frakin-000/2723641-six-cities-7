import store from '../store';

import type { Offer, Comment, City, SortName, User } from './types';
import { AuthorizationStatus, SubmitStatus } from '../const';


export type SiteData = {
    offers: Offer[];
    isOffersLoading: boolean;
    offer: Offer | null;
    isOfferLoading: boolean;
    favoriteOffers: Offer[];
    isFavoriteOffersLoading: boolean;
    premiumOffers: Offer[];
    comments: Comment[];
    commentStatus: SubmitStatus;
    commentRequestId?: string;
    favoriteMutationRequestIds: Record<string, string>;
    favoriteChanges: Record<string, { offer: Offer; revision: number }>;
    favoriteRevisions: { current: number; offers: number; favorites: number; offer: number; premium: number; comment: number };
    offersRequestId?: string;
    favoriteRequestId?: string;
    offerRequestId?: string;
    commentsRequestId?: string;
    premiumRequestId?: string;
};

export type SiteProcess = {
    city: City;
    sorting: SortName;
}

export type UserProcess = {
    authorizationStatus: AuthorizationStatus;
    user: User | null;
}

export type State = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
