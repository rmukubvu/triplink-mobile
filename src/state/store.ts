import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { 
  persistStore, 
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import authReducer from './slices/authSlice';
import trackingReducer from './slices/trackingSlice';
import cacheReducer from './slices/cacheSlice';
import messagingReducer from './slices/messagingSlice';
import notificationReducer from './slices/notificationSlice';

// Configure Redux Persist
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  // Only persist the auth state, tracking settings, cache metadata, messaging, and notifications
  whitelist: ['auth', 'tracking', 'cache', 'messaging', 'notifications'],
};

const rootReducer = combineReducers({
  auth: authReducer,
  tracking: trackingReducer,
  cache: cacheReducer,
  messaging: messagingReducer,
  notifications: notificationReducer,
  // Add more reducers here as needed
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these Redux Persist action types
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;