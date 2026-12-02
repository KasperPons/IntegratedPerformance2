export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export type Row = { [key: string]: JsonValue };

export interface EndpointParam {
  key: string;
  value?: string;
  required?: boolean;
}

export interface Endpoint {
  id: string;
  name: string;
  group: string;
  description?: string;
  path: string;
  params: EndpointParam[];
  method?: 'GET' | 'POST';
  body?: string | null;
}

export type MessageState = '' | 'error' | 'empty';

export interface EnvironmentInfo {
  name: string;
  configured: boolean;
  loaded: boolean;
}

export interface LoadResponse {
  data: JsonValue;
  status: number;
  error?: string;
}
