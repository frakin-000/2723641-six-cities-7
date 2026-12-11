import { configureStore } from '@reduxjs/toolkit';

import { createAPI } from '../api';
import { rootReducer } from './root-reducer';
import { fetchOffers, fetchFavoriteOffers, fetchUserStatus } from './action';
import history from '../history';

const api = createAPI(() => { store.dispatch(fetchUserStatus()); });
const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: { extraArgument: { api, history } },
  }),
});

const initialize = async (): Promise<void> => {
  await store.dispatch(fetchUserStatus());
  store.dispatch(fetchOffers());
  store.dispatch(fetchFavoriteOffers());
};

initialize();

export default store;
