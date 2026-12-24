import re
from typing import List, Dict, Any, Optional, Tuple

DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

HINDI_UNITS_AND_TENS: Dict[str, int] = {
    "शून्य": 0, "सिफर": 0, "ज़िरो": 0, "जीरो": 0,
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "छः": 6, "छे": 6, "सात": 7, "आठ": 8, "नौ": 9,
    "दस": 10, "ग्यारह": 11, "बारह": 12, "तेरह": 13, "चौदह": 14,
    "पंद्रह": 15, "पन्द्रह": 15, "सोलह": 16, "सत्रह": 17,
    "अठारह": 18, "अट्ठारह": 18, "उन्नीस": 19, "उनीस": 19,
    "बीस": 20, "इक्कीस": 21, "बाईस": 22, "तेईस": 23, "चौबीस": 24,
    "पच्चीस": 25, "छब्बीस": 26, "सत्ताईस": 27, "अट्ठाईस": 28,
    "उनतीस": 29, "उन्तीस": 29, "तीस": 30, "इकतीस": 31, "बत्तीस": 32,
    "तैंतीस": 33, "चौंतीस": 34, "पैंतीस": 35, "छत्तीस": 36,
    "सैंतीस": 37, "अड़तीस": 38, "उनतालीस": 39, "उन्तालीस": 39,
    "चालीस": 40, "इकतालीस": 41, "बयालीस": 42, "तैंतालीस": 43,
    "चवालीस": 44, "पैंतालीस": 45, "छियालीस": 46, "सैंतालीस": 47,
    "अड़तालीस": 48, "उनचास": 49, "उन्चास": 49, "पचास": 50,
    "इक्यावन": 51, "बावन": 52, "तिरपन": 53, "चौवन": 54,
    "पचपन": 55, "छप्पन": 56, "सत्तावन": 57, "अट्ठावन": 58,
    "उनसठ": 59, "उन्सठ": 59, "साठ": 60, "इकसठ": 61, "बासठ": 62,
    "तिरसठ": 63, "चौंसठ": 64, "पैंसठ": 65, "छियासठ": 66,
    "सड़सठ": 67, "अड़सठ": 68, "उनहत्तर": 69, "उन्हत्तर": 69,
    "सत्तर": 70, "इकहत्तर": 71, "बहत्तर": 72, "तिहत्तर": 73,
    "चौहत्तर": 74, "पचहत्तर": 75, "छिहत्तर": 76, "सतहत्तर": 77,
    "अठहत्तर": 78, "उनासी": 79, "उन्यासी": 79, "अस्सी": 80,
    "इक्यासी": 81, "बयासी": 82, "तिरासी": 83, "चौरासी": 84,
    "पचासी": 85, "छियासी": 86, "सत्तासी": 87, "अट्ठासी": 88,
    "नवासी": 89, "नबासी": 89, "नब्बे": 90, "इक्यानवे": 91, "इक्यानबे": 91,
    "बानवे": 92, "बानबे": 92, "तिरानवे": 93, "तिरानबे": 93,
    "चौरानवे": 94, "चौरानबे": 94, "पचानवे": 95, "पचानबे": 95,
    "छियानवे": 96, "छियानबे": 96, "सत्तानवे": 97, "सत्तानबे": 97,
    "अट्ठानवे": 98, "अट्ठानबे": 98, "निन्यानवे": 99, "निन्यानबे": 99,
}

HINDI_SCALES: Dict[str, int] = {
    "सौ": 100,
    "हजार": 1000,
    "हज़ार": 1000,
    "लाख": 100000,
    "करोड़": 10000000,
    "करोड": 10000000,
}

ENGLISH_UNITS: Dict[str, int] = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18,
    "nineteen": 19,
}

ENGLISH_TENS: Dict[str, int] = {
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}

ENGLISH_SCALES: Dict[str, int] = {
    "hundred": 100,
    "thousand": 1000,
    "million": 1000000,
    "billion": 1000000000,
}

PUNCT_SPLIT_RE = re.compile(r'^([^\w\u0900-\u097F]*)(.*?)([^\w\u0900-\u097F]*)$', re.UNICODE)


def split_punct(token: str) -> Tuple[str, str, str]:
    m = PUNCT_SPLIT_RE.match(token)
    if not m:
        return "", token, ""
    return m.group(1), m.group(2), m.group(3)


def parse_number_sequence(tokens: List[str], start_idx: int) -> Optional[Tuple[int, int]]:
    """
    Attempts to parse a sequence of spoken Hindi or English number words
    starting at start_idx. Returns (numeric_value, consumed_count) or None.
    """
    total = 0
    current = 0
    consumed = 0
    has_scale = False
    seq_lang: Optional[str] = None
    last_kind: Optional[str] = None  # 'unit', 'ten', 'scale'

    i = start_idx
    while i < len(tokens):
        raw = tokens[i]
        lead, core, trail = split_punct(raw)
        if not core or (consumed > 0 and lead):
            break

        low = core.lower()
        if low in HINDI_UNITS_AND_TENS and (seq_lang is None or seq_lang == "hi"):
            if last_kind in ("unit", "ten"):
                break
            seq_lang = "hi"
            current += HINDI_UNITS_AND_TENS[low]
            last_kind = "unit"
            consumed += 1
        elif low in HINDI_SCALES and (seq_lang is None or seq_lang == "hi"):
            seq_lang = "hi"
            scale = HINDI_SCALES[low]
            if current == 0:
                current = 1
            if scale == 100:
                current *= scale
            else:
                total += current * scale
                current = 0
            has_scale = True
            last_kind = "scale"
            consumed += 1
        elif low in ENGLISH_UNITS and (seq_lang is None or seq_lang == "en"):
            if last_kind == "unit":
                break
            seq_lang = "en"
            current += ENGLISH_UNITS[low]
            last_kind = "unit"
            consumed += 1
        elif low in ENGLISH_TENS and (seq_lang is None or seq_lang == "en"):
            if last_kind in ("unit", "ten"):
                break
            seq_lang = "en"
            current += ENGLISH_TENS[low]
            last_kind = "ten"
            consumed += 1
        elif low in ENGLISH_SCALES and (seq_lang is None or seq_lang == "en"):
            seq_lang = "en"
            scale = ENGLISH_SCALES[low]
            if current == 0:
                current = 1
            if scale == 100:
                current *= scale
            else:
                total += current * scale
                current = 0
            has_scale = True
            last_kind = "scale"
            consumed += 1
        else:
            break

        i += 1
        if trail:
            break

    if consumed == 0:
        return None

    # Avoid converting standalone English "one" (often used as a pronoun: "this one")
    if consumed == 1 and not has_scale:
        _, core, _ = split_punct(tokens[start_idx])
        if core.lower() == "one":
            return None

    return total + current, consumed


def normalize_numbers_in_words(words: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Converts spoken Hindi/English number words and Devanagari numerals
    into English digits (e.g. 'अट्ठारह' -> '18', 'दो सौ' -> '200', '१८' -> '18'),
    leaving all non-number words untouched.
    """
    if not words:
        return words

    tokens = [w["word"].translate(DEVANAGARI_DIGITS) for w in words]
    result: List[Dict[str, Any]] = []
    i = 0
    new_idx = 0

    while i < len(words):
        parsed = parse_number_sequence(tokens, i)
        if parsed is not None:
            value, consumed = parsed
            first = words[i]
            last = words[i + consumed - 1]
            lead, _, _ = split_punct(tokens[i])
            _, _, trail = split_punct(tokens[i + consumed - 1])
            new_idx += 1
            min_conf = min(
                float(words[k].get("confidence", 0.9))
                for k in range(i, i + consumed)
            )
            result.append({
                "id": f"w_{new_idx}",
                "word": f"{lead}{value}{trail}",
                "start": first["start"],
                "end": last["end"],
                "confidence": round(min_conf, 3),
            })
            i += consumed
        else:
            w = words[i]
            new_idx += 1
            result.append({
                "id": f"w_{new_idx}",
                "word": tokens[i],
                "start": w["start"],
                "end": w["end"],
                "confidence": w.get("confidence", 0.9),
            })
            i += 1

    return result
