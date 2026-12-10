export class HttpError extends Error {
  constructor(status, detail, headers) {
    super(detail)
    this.status = status
    this.headers = headers
  }
}