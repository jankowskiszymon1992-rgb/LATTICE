from typing import Dict, Any, List
from collections import defaultdict

# Simple in-process long term memory (can be swapped to Mongo/vector store later)

class LongTermMemory:
    def __init__(self):
        self._pricing: Dict[str, Dict[str, Any]] = {}            # user_id -> pricing dict
        self._notes: Dict[str, List[Dict[str, Any]]] = defaultdict(list)  # user_id -> list of notes

    # Pricing (cennik)
    def save_user_pricing(self, user_id: str, pricing_data: Dict[str, Any]):
        self._pricing[user_id] = pricing_data

    def get_user_pricing(self, user_id: str) -> Dict[str, Any]:
        return self._pricing.get(user_id, {})

    # Notes
    def save_note(self, user_id: str, note: Dict[str, Any]):
        self._notes[user_id].append(note)

    def get_relevant_notes(self, user_id: str, query: str = "") -> List[Dict[str, Any]]:
        # MVP: return last 5 notes; ignore query for now
        return self._notes.get(user_id, [])[-5:]

memory_singleton: LongTermMemory = LongTermMemory()
