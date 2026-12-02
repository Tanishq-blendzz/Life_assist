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

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")

_client = None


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

def generate_response(system_prompt: str, user_message: str) -> str:
    """
    Sends a prompt to Gemini and returns the generated response.
    """

    client = get_client()

    try:

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=user_message,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.7,
                max_output_tokens=1024,
            ),
        )

        if not response:
            raise RuntimeError("Gemini returned no response.")

        if not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text.strip()

    except Exception as e:
        logger.exception("Gemini API Error")
        raise map_gemini_error(e)


def generate_response_stream(system_prompt: str, user_message: str):
    """
    Streams response chunks from Gemini.
    """
    client = get_client()

    try:
        response_stream = client.models.generate_content_stream(
            model=MODEL_NAME,
            contents=user_message,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.7,
                max_output_tokens=1024,
            ),
        )

        for chunk in response_stream:
            if chunk.text:
                yield chunk.text

    except Exception as e:
        mapped = map_gemini_error(e)
        logger.exception("Gemini Streaming Error")
        yield f"\n[{mapped.friendly_message}]"


def generate_json_response(system_prompt: str, user_message: str) -> str:
    """
    Requests JSON response format from Gemini.
    """
    client = get_client()

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=user_message,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.2,
                response_mime_type="application/json",
                max_output_tokens=1024,
            ),
        )

        if not response or not response.text:
            raise RuntimeError("Gemini returned an empty JSON response.")

        return response.text.strip()

    except Exception as e:
        logger.exception("Gemini JSON Generation Error")
        raise map_gemini_error(e)