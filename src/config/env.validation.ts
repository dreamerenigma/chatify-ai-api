import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  APP_NAME: Joi.string().default('Chatify'),
  PORT: Joi.number().port().default(3001),
  API_PREFIX: Joi.string().default('api'),
  API_VERSION: Joi.string().default('v1'),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3003'),
  FIREBASE_PROJECT_ID: Joi.string().required(),
  GOOGLE_APPLICATION_CREDENTIALS: Joi.string().optional(),
  AI_PROVIDER: Joi.string().valid('mock', 'ollama').default('mock'),
  AI_MODEL: Joi.string().default('mock-chat'),
  OLLAMA_BASE_URL: Joi.string().uri().default('http://localhost:11434'),
  OLLAMA_KEEP_ALIVE: Joi.string().default('10m'),
  VISION_PROVIDER: Joi.string().valid('mock', 'ollama').default('ollama'),
  VISION_MODEL: Joi.string().default('qwen3-vl:4b'),
  VISION_TEMPERATURE: Joi.number().min(0).max(2).default(0.3),
  VISION_MAX_TOKENS: Joi.number().integer().positive().default(1024),
  VISION_TIMEOUT_MS: Joi.number().integer().min(1000).default(180000),
});
