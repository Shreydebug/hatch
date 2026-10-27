export type ApiFieldErrors = Record<string, string>;

export class ClientApiError extends Error {
  status: number;
  code: string;
  fields: ApiFieldErrors;

  constructor(
    status: number,
    code: string,
    message: string,
    fields: ApiFieldErrors = {},
  ) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  formData?: FormData;
};

export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("accept", "application/json");
  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body,
    credentials: "same-origin",
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorPayload = (payload as {
      error?: {
        code?: string;
        message?: string;
        fields?: ApiFieldErrors;
        details?: unknown;
      };
    } | null)?.error;
    const details = errorPayload?.details;
    const fields =
      errorPayload?.fields ??
      (details && typeof details === "object" ? (details as ApiFieldErrors) : {});
    throw new ClientApiError(
      response.status,
      errorPayload?.code ?? "REQUEST_FAILED",
      errorPayload?.message ?? "Something went wrong. Please try again.",
      fields,
    );
  }

  return (payload as { data: T }).data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
