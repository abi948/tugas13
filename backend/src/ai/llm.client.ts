import { ServiceUnavailableException } from '@nestjs/common';

export const PROVIDERS = ['gemini', 'groq', 'openrouter'] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface AiConfig {
  provider: Provider;
  model: string;
  apiKey: string;
}

export interface LlmRequest {
  system: string;
  user: string;
  maxTokens?: number;
}

type FetchFn = typeof fetch;

const TIMEOUT_MS = 30_000;

export function readAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const provider = (env.AI_PROVIDER ?? '').trim().toLowerCase();
  const model = (env.AI_MODEL ?? '').trim();
  const apiKey = (env.AI_API_KEY ?? '').trim();

  if (!PROVIDERS.includes(provider as Provider)) {
    throw new ServiceUnavailableException(
      `Fitur AI belum aktif: AI_PROVIDER harus salah satu dari ${PROVIDERS.join(' | ')} (di backend/.env)`,
    );
  }
  if (!model || !apiKey || apiKey === 'isi-api-key-anda-di-sini') {
    throw new ServiceUnavailableException(
      'Fitur AI belum aktif: AI_MODEL dan AI_API_KEY belum diisi di backend/.env',
    );
  }
  return { provider: provider as Provider, model, apiKey };
}

async function postJson(
  fetchFn: FetchFn,
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<any> {
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const rawDetail = (await res.text().catch(() => '')).slice(0, 300);
    const authVal = headers['x-goog-api-key'] ?? headers.Authorization?.replace(/^Bearer\s+/i, '') ?? '';
    const detail = authVal ? rawDetail.replaceAll(authVal, '[REDACTED]') : rawDetail;
    throw new Error(`Provider AI membalas ${res.status}: ${detail}`);
  }
  return res.json();
}

async function callGemini(cfg: AiConfig, req: LlmRequest, fetchFn: FetchFn): Promise<string> {
  const data = await postJson(
    fetchFn,
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`,
    { 'x-goog-api-key': cfg.apiKey },
    {
      systemInstruction: { parts: [{ text: req.system }] },
      contents: [{ role: 'user', parts: [{ text: req.user }] }],
      generationConfig: {
        maxOutputTokens: req.maxTokens ?? 2048,
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    },
  );
  const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('')
    .trim();
}

async function callOpenAiCompatible(
  cfg: AiConfig,
  req: LlmRequest,
  fetchFn: FetchFn,
  baseUrl: string,
): Promise<string> {
  const data = await postJson(
    fetchFn,
    `${baseUrl}/chat/completions`,
    { Authorization: `Bearer ${cfg.apiKey}` },
    {
      model: cfg.model,
      max_tokens: req.maxTokens ?? 2048,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: req.system },
        { role: 'user', content: req.user },
      ],
    },
  );
  return String(data?.choices?.[0]?.message?.content ?? '').trim();
}

export function generateText(cfg: AiConfig, req: LlmRequest, fetchFn: FetchFn = fetch): Promise<string> {
  switch (cfg.provider) {
    case 'gemini':
      return callGemini(cfg, req, fetchFn);
    case 'groq':
      return callOpenAiCompatible(cfg, req, fetchFn, 'https://api.groq.com/openai/v1');
    case 'openrouter':
      return callOpenAiCompatible(cfg, req, fetchFn, 'https://openrouter.ai/api/v1');
  }
}
