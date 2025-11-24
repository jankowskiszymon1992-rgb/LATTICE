from typing import Dict, Any, List
from .routing import router_singleton
from ..agents import kosztorys_elektryk, podatki_zus, analiza_dokumentow, planista_zlecenia
from ..memory.long_term_memory import memory_singleton

class Orchestrator:
    def __init__(self):
        self.router = router_singleton

    def handle(self, user_id: str, message: str, attachments: List[dict] | None) -> Dict[str, Any]:
        tags = self.router.tag_message(message)
        agent_cfg = self.router.choose_agent(tags)
        name = agent_cfg.name if agent_cfg else "kosztorys_elektryk"
        model = agent_cfg.model if agent_cfg else None

        if name == "kosztorys_elektryk":
            res = kosztorys_elektryk.run(user_id, message, attachments, model)
        elif name == "podatki_zus":
            res = podatki_zus.run(user_id, message, attachments, model)
        elif name == "analiza_dokumentow":
            res = analiza_dokumentow.run(user_id, message, attachments, model)
        elif name == "planista_zlecenia":
            res = planista_zlecenia.run(user_id, message, attachments, model)
        else:
            res = kosztorys_elektryk.run(user_id, message, attachments, model)

        # Zapisz ważne notatki/kosztorysy do pamięci (MVP: ostatnia odpowiedź jako note)
        memory_singleton.save_note(user_id, {"tags": tags, "message": message, "reply": res.get("reply")})

        # Uprość odpowiedź (już w agentach dbamy o prosty język)
        return res

orch_singleton: Orchestrator = Orchestrator()
