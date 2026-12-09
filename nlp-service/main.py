import re
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="FleetCommand NLP")

PLACES = {
    "north ridge": (35.8000, -78.6382),
    "depot": (35.7700, -78.6100),
    "river crossing": (35.7600, -78.6700),
    "base": (35.7796, -78.6382),
}

class ParseRequest(BaseModel):
    text: str
    vehicle_ids: list[int]
    kinds: dict[int, str]

def parse_command(text: str, ids: list[int], kinds: dict[int, str]) -> dict:
    t = text.lower()
    if re.search(r"\ball\b", t):
        want = [i for i in ids if ("drone" not in t and "ground" not in t)
                or ("drone" in t and kinds[i] == "drone")
                or ("ground" in t and kinds[i] == "ground")]
    else:
        want = [int(n) for n in re.findall(r"\b\d+\b", t) if int(n) in ids]
    if not want:
        return {"error": "No vehicles recognised in command"}
    if re.search(r"\b(hold|stop|halt)\b", t):
        return {"action": "hold", "ids": want}
    if re.search(r"\b(return|rtb)\b", t):
        return {"action": "return", "ids": want}
    for name, (lat, lng) in PLACES.items():
        if name in t:
            return {"action": "goto", "ids": want, "target": {"name": name, "lat": lat, "lng": lng}}
    return {"error": "Could not understand the destination or action"}

@app.post("/parse")
def parse(req: ParseRequest):
    # Swap in an LLM call here; keep parse_command as the offline fallback.
    return parse_command(req.text, req.vehicle_ids, req.kinds)
