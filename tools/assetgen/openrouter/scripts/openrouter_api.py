#!/usr/bin/env python3
"""OpenRouter image API client: model catalog, fallbacks, retries and cost caps."""
from __future__ import annotations

import base64
import json
import os
import time
from datetime import datetime, timezone
from pathlib import Path

import requests

REPO_ROOT = Path(__file__).resolve().parents[4]
OPENROUTER_ROOT = Path(__file__).resolve().parents[1]
API_BASE = "https://openrouter.ai/api/v1"
IMAGES_URL = f"{API_BASE}/images"
IMAGE_MODELS_URL = f"{API_BASE}/images/models"
HISTORY_PATH = OPENROUTER_ROOT / "data" / "generation_history.json"
CATALOG_PATH = OPENROUTER_ROOT / "data" / "model_catalog.json"


def load_api_key() -> str:
    key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if key:
        return key
    for path in (REPO_ROOT / ".env", Path.home() / ".config" / "openrouter.env"):
        if not path.exists():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("OPENROUTER_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


def load_history() -> list[dict]:
    if not HISTORY_PATH.exists():
        return []
    try:
        return json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_history(history: list[dict]) -> None:
    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    HISTORY_PATH.write_text(
        json.dumps(history, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def today_cost(history: list[dict]) -> float:
    today = datetime.now(timezone.utc).date().isoformat()
    total = 0.0
    for entry in history:
        if not str(entry.get("created_at", "")).startswith(today):
            continue
        cost = entry.get("cost")
        if isinstance(cost, (int, float)):
            total += float(cost)
    return total


class ModelCatalog:
    def __init__(self, allow_network: bool = True) -> None:
        self.models: dict[str, dict] = {}
        self.fetched_at: float = 0.0
        if allow_network:
            self.refresh()

    def refresh(self) -> None:
        try:
            response = requests.get(IMAGE_MODELS_URL, timeout=30)
            response.raise_for_status()
            payload = response.json()
            self.models = {
                model["id"]: model for model in payload.get("data", [])
                if model.get("id")
            }
            self.fetched_at = time.time()
            CATALOG_PATH.parent.mkdir(parents=True, exist_ok=True)
            CATALOG_PATH.write_text(
                json.dumps(
                    {"fetched_at": self.fetched_at, "data": list(self.models.values())},
                    ensure_ascii=False,
                    indent=2,
                ),
                encoding="utf-8",
            )
        except Exception as error:
            print(f"[catalog] live model list unavailable: {error}")
            self.load_cache()

    def load_cache(self) -> None:
        if not CATALOG_PATH.exists():
            return
        try:
            payload = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
            self.models = {
                model["id"]: model for model in payload.get("data", [])
                if model.get("id")
            }
            self.fetched_at = float(payload.get("fetched_at") or 0)
        except Exception:
            self.models = {}

    def get(self, model_id: str) -> dict | None:
        return self.models.get(model_id)

    def supports_reference(self, model_id: str) -> bool:
        info = self.get(model_id)
        if info:
            for modality in info.get("input_modalities") or []:
                if modality.get("type") == "image":
                    references = (modality.get("supported_inputs") or {}).get(
                        "references"
                    )
                    if references and int(references.get("max", 0)) > 0:
                        return True
            return False
        return model_id in {
            "black-forest-labs/flux-3-image-klein",
            "black-forest-labs/flux-3-image",
            "black-forest-labs/flux-3-1-image",
            "black-forest-labs/flux.2-klein-4b",
            "black-forest-labs/flux.2-flex",
            "black-forest-labs/flux.2-pro",
            "bytedance-seed/seedream-5-0-flash",
            "bytedance-seed/seedream-5-5",
            "google/gemini-3-pro-image",
            "google/gemini-3.1-flash-image",
        }

    def supports_transparent(self, model_id: str) -> bool:
        info = self.get(model_id)
        if info:
            background = (info.get("supported_parameters") or {}).get("background")
            return bool(background and "transparent" in (background.get("values") or []))
        return model_id in {
            "bytedance-seed/seedream-5-0-flash",
            "bytedance-seed/seedream-5-5",
        }

    def supports_resolution(self, model_id: str) -> bool:
        info = self.get(model_id)
        if info:
            return "resolution" in (info.get("supported_parameters") or {})
        return model_id != "recraft/recraft-v4.1-flash-v2"

    def supports_aspect(self, model_id: str) -> bool:
        info = self.get(model_id)
        if info:
            return "aspect_ratio" in (info.get("supported_parameters") or {})
        return True


class OpenRouterError(RuntimeError):
    pass


class DailyCapExceeded(OpenRouterError):
    pass


class OpenRouterClient:
    def __init__(
        self,
        models_config: dict,
        api_key: str | None = None,
        max_cost: float | None = None,
    ) -> None:
        self.config = models_config
        self.api_key = api_key if api_key is not None else load_api_key()
        self.max_cost = (
            max_cost if max_cost is not None
            else float(models_config.get("daily_cap_usd", 3.0))
        )
        self.max_retries = int(models_config.get("max_retries", 3))
        self.retry_base = float(models_config.get("retry_base_seconds", 3.0))
        self.catalog = ModelCatalog(allow_network=True)
        self.history = load_history()

    def check_key(self) -> bool:
        return bool(self.api_key.strip())

    def check_models(self, model_ids: list[str]) -> dict[str, bool]:
        return {model: self.catalog.get(model) is not None for model in model_ids}

    def generate(
        self,
        key: str,
        prompt: str,
        model_id: str,
        aspect_ratio: str = "1:1",
        resolution: str | None = "1K",
        alpha: bool = True,
        reference_data_url: str | None = None,
    ) -> dict:
        if not self.api_key:
            raise OpenRouterError(
                "OPENROUTER_API_KEY is missing. Add it to .env or export it."
            )

        cost_so_far = today_cost(self.history)
        if cost_so_far >= self.max_cost:
            raise DailyCapExceeded(
                f"Daily cap reached (${cost_so_far:.3f} >= ${self.max_cost:.3f})"
            )

        candidates = [model_id]
        for fallback in self.config.get("fallback", []):
            if fallback not in candidates:
                candidates.append(fallback)

        last_error = "no model candidates"
        for candidate in candidates:
            info = self.catalog.get(candidate)
            if info is None:
                last_error = f"{candidate}: not in image model catalog"
                print(f"[model] skip {candidate}: not in catalog")
                continue

            payload: dict = {
                "model": candidate,
                "prompt": prompt,
                "n": 1,
                "output_format": "png",
                "response_format": "b64_json",
            }
            if self.catalog.supports_aspect(candidate):
                payload["aspect_ratio"] = aspect_ratio
            if (
                resolution
                and self.catalog.supports_resolution(candidate)
            ):
                payload["resolution"] = resolution
            if (
                alpha
                and self.catalog.supports_transparent(candidate)
            ):
                payload["background"] = "transparent"
            if reference_data_url and self.catalog.supports_reference(candidate):
                payload["input_references"] = [
                    {
                        "type": "image_url",
                        "image_url": {"url": reference_data_url},
                    }
                ]

            for attempt in range(1, self.max_retries + 1):
                try:
                    response = requests.post(
                        IMAGES_URL,
                        headers={
                            "Authorization": f"Bearer {self.api_key}",
                            "Content-Type": "application/json",
                            "HTTP-Referer": "https://github.com/kimkwontae/TerryWorld",
                            "X-Title": "TerryWorld asset generation",
                        },
                        json=payload,
                        timeout=300,
                    )
                    if response.status_code == 401:
                        raise OpenRouterError("401 Unauthorized: check OPENROUTER_API_KEY")
                    if response.status_code == 402:
                        raise OpenRouterError("402 Payment Required: add OpenRouter credits")
                    if response.status_code in (400, 404, 422):
                        detail = _error_text(response)
                        last_error = f"{candidate}: HTTP {response.status_code} {detail}"
                        print(f"[model] {candidate} rejected: {last_error}")
                        break
                    if response.status_code == 429 or response.status_code >= 500:
                        detail = _error_text(response)
                        last_error = f"{candidate}: HTTP {response.status_code} {detail}"
                        if attempt < self.max_retries:
                            time.sleep(self.retry_base * attempt)
                            continue
                        print(f"[model] {candidate} exhausted retries: {last_error}")
                        break
                    if response.status_code != 200:
                        last_error = f"{candidate}: HTTP {response.status_code} {_error_text(response)}"
                        break

                    result = response.json()
                    datum = (result.get("data") or [{}])[0]
                    raw: bytes | None = None
                    if datum.get("b64_json"):
                        raw = base64.b64decode(datum["b64_json"])
                    elif datum.get("url"):
                        download = requests.get(datum["url"], timeout=120)
                        download.raise_for_status()
                        raw = download.content
                    if not raw:
                        last_error = f"{candidate}: response contained no image"
                        break

                    usage = result.get("usage") or {}
                    cost = usage.get("cost")
                    entry = {
                        "key": key,
                        "model": candidate,
                        "prompt": prompt,
                        "cost": cost,
                        "usage": usage,
                        "created_at": datetime.now(timezone.utc).isoformat(),
                    }
                    self.history.append(entry)
                    save_history(self.history)
                    return {
                        "bytes": raw,
                        "model": candidate,
                        "usage": usage,
                        "cost": cost,
                        "payload": payload,
                    }
                except requests.RequestException as error:
                    last_error = f"{candidate}: {error}"
                    if attempt < self.max_retries:
                        time.sleep(self.retry_base * attempt)
                        continue
                    break
                except OpenRouterError:
                    raise

        raise OpenRouterError(last_error)


def _error_text(response: requests.Response) -> str:
    try:
        payload = response.json()
        error = payload.get("error") or payload
        return json.dumps(error, ensure_ascii=False)[:500]
    except Exception:
        return response.text[:500]
