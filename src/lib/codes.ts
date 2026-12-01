import * as Crypto from 'expo-crypto';

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
/** A 12-letter code for an invite link, made on the phone from secure random numbers. */
export const newCode = () => Array.from(Crypto.getRandomValues(new Uint8Array(12)), (b) => ALPHABET[b % ALPHABET.length]).join('');
