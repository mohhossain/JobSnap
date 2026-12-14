/** Central application identity; domain models are deferred to their approved phase. */
export interface AppIdentity {
  readonly name: string;
  readonly company: string;
  readonly phase: number;
}
