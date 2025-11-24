from typing import List, Dict, Any
import yaml
import os

class AgentConfig:
    def __init__(self, name: str, description: str, tags: List[str], model: str):
        self.name = name
        self.description = description
        self.tags = tags
        self.model = model

class Router:
    def __init__(self, config_path: str = None):
        self.config_path = config_path or os.path.join(os.path.dirname(__file__), "..", "config", "agents.yaml")
        self.agents: List[AgentConfig] = []
        self._load()

    def _load(self):
        path = os.path.abspath(self.config_path)
        with open(path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f) or {}
        items = data.get("agents", [])
        self.agents = [AgentConfig(a.get("name"), a.get("description"), a.get("tags", []), a.get("model")) for a in items]

    def tag_message(self, text: str) -> List[str]:
        t = text.lower()
        tags: List[str] = []
        if any(k in t for k in ["koszt", "wycena", "gniazd", "lampa", "instalacj"]):
            tags += ["kosztorys", "elektryka", "wycena"]
        if any(k in t for k in ["zus", "podat", "umowa", "zatrudn"]):
            tags += ["podatki", "zus", "zatrudnienie"]
        if any(k in t for k in ["pdf", "umowa", "dokument", "regulamin", "analiz"]):
            tags += ["dokument", "pdf", "umowa", "analiza"]
        if any(k in t for k in ["plan", "harmonogram", "kiedy", "termin", "czas"]):
            tags += ["planowanie", "harmonogram", "czas_pracy"]
        if not tags:
            tags.append("ogolne")
        return list(dict.fromkeys(tags))

    def choose_agent(self, tags: List[str]) -> AgentConfig:
        # simple scoring by tag overlap
        best = None
        best_score = -1
        for a in self.agents:
            score = len(set(tags) & set(a.tags))
            if score > best_score:
                best = a
                best_score = score
        # fallback to first
        return best or (self.agents[0] if self.agents else None)

router_singleton: Router = Router()
