import { Platform } from 'react-native';

/** Run animations on the native thread on iOS/Android; the web has no native driver (it would warn and fall back). */
export const nativeDriver = Platform.OS !== 'web';
