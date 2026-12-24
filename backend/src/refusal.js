/** A request the server understood but will not carry out; becomes the HTTP answer. */
export class Refusal extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function refuse(status, message) {
  throw new Refusal(status, message);
}
