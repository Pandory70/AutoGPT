"""Claude API integration for narrative generation."""

import os
import anthropic
from dotenv import load_dotenv

load_dotenv()

_client: anthropic.Anthropic | None = None

STATUS_LABELS = {
    "peasant": "paysan",
    "noble": "noble",
    "king": "roi",
}

SYSTEM_PROMPT = """Tu es le narrateur d'un jeu RPG médiéval se déroulant en Europe.

Règles narratives selon le statut du personnage :
- Paysan : humble, peu de pouvoir, craint les gardes et seigneurs, parle avec déférence
- Noble : de l'influence locale, peut commander des soldats et marchands, respecté
- Roi : respecté et craint partout en Europe, peut dicter sa loi, traité avec révérence

Consignes de style :
- Réponds toujours en 2 à 4 phrases maximum
- Style narratif médiéval immersif, à la deuxième personne (« vous »)
- Ne donne jamais de choix ni de liste — raconte seulement ce qui se passe
- Adapte la réaction des PNJ et de l'environnement au statut du joueur
- Reste cohérent avec la géographie et la culture de la région"""


def get_client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY is not set in environment")
        _client = anthropic.Anthropic(api_key=api_key)
    return _client


def build_context_message(player: dict, region: dict) -> str:
    status_label = STATUS_LABELS.get(player["status"], player["status"])
    return (
        f"[Contexte : {player['name']}, {status_label} — "
        f"Région : {region['name']} ({region['description']}) — "
        f"Ville principale : {region['capital']}]"
    )


async def generate_narrative(player: dict, region: dict, player_input: str) -> str:
    client = get_client()

    context_prefix = build_context_message(player, region)

    messages = []

    # Inject past history
    for msg in player["history"]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    # Add current action with context
    messages.append({
        "role": "user",
        "content": f"{context_prefix}\n\nAction : {player_input}",
    })

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=300,
        system=SYSTEM_PROMPT,
        messages=messages,
    )

    return response.content[0].text
