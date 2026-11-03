import { NullLogger } from './null-logger';
type ConsoleImpl = typeof console | typeof NullLogger;
export declare const Logger: ConsoleImpl;
export {};
