export type AiContentPart =
  | { type: 'text'; text: string; }
  | { type: 'image'; data: string; mimeType: string; };
