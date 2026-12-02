import logging
import os

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

# ---------------------------------------------------------
# Exceptions & Error Mapping
# ---------------------------------------------------------

class GeminiServiceError(RuntimeError):
    def __init__(self, message: str, status_code: int = 500, friendly_message: str = None):
        super().__init__(message)
        self.status_code = status_code
        self.friendly_message = friendly_message or message


def map_gemini_error(err: Exception) -> GeminiServiceError:
    """
    Translates technical Gemini exceptions (ClientError, 400, 401, 403, 404, 429, 500)
    into structured errors with user-friendly explanations.
    """
    err_str = str(err)
    status_code = getattr(err, "code", 500)

    if "429" in err_str or status_code == 429 or "RESOURCE_EXHAUSTED" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=429,
            friendly_message="AI service rate limit reached. The quota has been temporarily exhausted. Please retry in a few moments."
        )
    if "404" in err_str or status_code == 404 or "NOT_FOUND" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=404,
            friendly_message=f"Requested AI model '{MODEL_NAME}' is currently unavailable or deprecated. Please check configuration."
        )
    if "401" in err_str or status_code == 401 or "UNAUTHENTICATED" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=401,
            friendly_message="AI authentication failed. Please verify your GEMINI_API_KEY environment variable."
        )
    if "403" in err_str or status_code == 403 or "PERMISSION_DENIED" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=403,
            friendly_message="AI permission denied. The current API key lacks permissions for this model or operation."
        )
    if "400" in err_str or status_code == 400 or "INVALID_ARGUMENT" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=400,
            friendly_message="Invalid request sent to the AI service. Please check your message parameters."
        )
    if "503" in err_str or status_code == 503 or "UNAVAILABLE" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=503,
            friendly_message="The AI model is currently experiencing high demand. Please try again in a few moments."
        )
    if "ConnectError" in err_str or "getaddrinfo" in err_str:
        return GeminiServiceError(
            message=err_str,
            status_code=503,
            friendly_message="Unable to reach Google AI servers. Please check your network connection."
        )
    return GeminiServiceError(
        message=err_str,
        status_code=500,
        friendly_message="An unexpected error occurred while communicating with LifeAssist AI. Please try again later."
    )


# ---------------------------------------------------------
# Configuration
# ---------------------------------------------------------

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"]

_client = None


def _candidate_models() -> list[str]:
    """Returns primary model followed by unique fallback models."""
    models = [MODEL_NAME]
    for m in FALLBACK_MODELS:
        if m not in models:
            models.append(m)
    return models


def _is_retryable_model_error(err: Exception) -> bool:
    """Returns True when a model is temporarily unavailable (503) or missing (404)."""
    err_str = str(err)
    status_code = getattr(err, "code", None)
    return (
        status_code in (404, 503)
        or "503" in err_str
        or "UNAVAILABLE" in err_str
        or "404" in err_str
        or "NOT_FOUND" in err_str
    )


# ---------------------------------------------------------
# Gemini Client
# ---------------------------------------------------------

def get_client() -> genai.Client:
    """
    Returns a singleton Gemini client.
    """

    global _client

    if _client:
        return _client

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing from environment variables.")

    _client = genai.Client(api_key=api_key)

    logger.info("Gemini client initialized.")

    return _client


# ---------------------------------------------------------
# Chat Function
# ---------------------------------------------------------

def _generate_with_fallback(user_message: str, config: types.GenerateContentConfig) -> str:
    """Calls Gemini generate_content, falling back across candidate models on 503/404."""
    client = get_client()
    last_error = None

    for model_name in _candidate_models():
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=user_message,
                config=config,
            )

            if not response:
                raise RuntimeError("Gemini returned no response.")
            if not response.text:
                raise RuntimeError("Gemini returned an empty response.")

            return response.text.strip()
        except Exception as e:
            last_error = e
            if _is_retryable_model_error(e):
                logger.warning(f"Model '{model_name}' unavailable ({e}); trying fallback model.")
                continue
            logger.exception("Gemini API Error")
            raise map_gemini_error(e)

    logger.exception("Gemini API Error (all fallback models failed)", exc_info=last_error)
    raise map_gemini_error(last_error)


def generate_response(system_prompt: str, user_message: str) -> str:
    """
    Sends a prompt to Gemini and returns the generated response.
    """
    config = types.GenerateContentConfig(
        system_instruction=system_prompt,
        temperature=0.7,
        max_output_tokens=1024,
    )
    return _generate_with_fallback(user_message, config)


def generate_response_stream(system_prompt: str, user_message: str):
    """
    Streams response chunks from Gemini.
    """
    client = get_client()
    config = types.GenerateContentConfig(
        system_instruction=system_prompt,
        temperature=0.7,
        max_output_tokens=1024,
    )
    last_error = None

    for model_name in _candidate_models():
        yielded = False
        try:
            response_stream = client.models.generate_content_stream(
                model=model_name,
                contents=user_message,
                config=config,
            )

            for chunk in response_stream:
                if chunk.text:
                    yielded = True
                    yield chunk.text
            return
        except Exception as e:
            last_error = e
            if not yielded and _is_retryable_model_error(e):
                logger.warning(f"Stream model '{model_name}' unavailable ({e}); trying fallback model.")
                continue
            mapped = map_gemini_error(e)
            logger.exception("Gemini Streaming Error")
            yield f"\n[{mapped.friendly_message}]"
            return

    mapped = map_gemini_error(last_error)
    logger.exception("Gemini Streaming Error (all fallback models failed)", exc_info=last_error)
    yield f"\n[{mapped.friendly_message}]"


def generate_json_response(system_prompt: str, user_message: str) -> str:
    """
    Requests JSON response format from Gemini.
    """
    config = types.GenerateContentConfig(
        system_instruction=system_prompt,
        temperature=0.2,
        response_mime_type="application/json",
        max_output_tokens=1024,
    )
    return _generate_with_fallback(user_message, config)