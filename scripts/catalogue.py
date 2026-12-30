"""Reconstruit l’index local à partir du SRD 5.1 sous licence CC BY 4.0."""

import argparse
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from xml.etree import ElementTree as ET


URL = "https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf"
SHA256 = "2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0"
OUTPUT = Path(__file__).resolve().parents[1] / "public/catalogue.json"
ATTRIBUTION = (
    "This work includes material taken from the System Reference Document 5.1 "
    "(“SRD 5.1”) by Wizards of the Coast LLC and available at "
    "https://dnd.wizards.com/resources/systems-reference-document. "
    "The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 "
    "International License available at https://creativecommons.org/licenses/by/4.0/legalcode."
)


def document(local):
    if local:
        pdf = local.read_bytes()
    else:
        with urlopen(URL, timeout=45) as response:
            pdf = response.read()
    if hashlib.sha256(pdf).hexdigest() != SHA256:
        raise ValueError("Édition du SRD inattendue. Contrôler la source et sa licence.")
    with TemporaryDirectory() as directory:
        path = Path(directory) / "srd.pdf"
        path.write_bytes(pdf)
        xml = subprocess.check_output(["pdftohtml", "-xml", "-i", "-stdout", str(path)])
    return ET.fromstring(xml)


def clean(line):
    # Le PDF combine plusieurs glyphes différents pour certains traits d’union.
    text = " ".join("".join(line.itertext()).split())
    return re.sub(r"[-\u00ad‐‑]+", "-", text)


def record(name, page, **stats):
    key = re.sub("[^a-z0-9]+", "-", name.lower().replace("’", "")).strip("-")
    return dict(id=key, name=name, page=page, **stats)


def weapons(doc):
    # La table de la page 66 place le nom dans la première colonne.
    rows = {}
    for line in doc.find("page[@number='66']").findall("text"):
        if int(line.get("top")) < 770:
            rows.setdefault(line.get("top"), []).append(clean(line))
    for row in rows.values():
        match = re.search(r"\d+ [cgs]p (\d+d\d+|1) (bludgeoning|piercing|slashing)", " ".join(row))
        if match:
            dice, damage_type = match.groups()
            if "d" in dice:
                count, faces = map(int, dice.split("d"))
                mean = count * (faces + 1) / 2
            else:
                mean = int(dice)
        elif row[0] == "Net":
            dice, damage_type, mean = "0", None, 0
        else:
            continue
        yield record(row[0], 66, dice=dice, damageType=damage_type, mean=mean)


def sections(doc):
    # Les noms des sorts et les titres des blocs de créatures sont imprimés en rouge.
    titles = {f.get("id") for f in doc.iter("fontspec")
              if f.get("color") == "#943634" and f.get("size") == "18"}
    current = None
    for page in doc.findall("page"):
        number = int(page.get("number"))
        for line in page.findall("text"):
            value = clean(line)
            if not value:
                continue
            if line.get("font") in titles:
                if current:
                    yield current
                current = (number, value, [])
            elif current and int(line.get("top")) < 1120:
                current[2].append(value)
    if current:
        yield current


def extract(doc):
    data = dict(
        attribution=ATTRIBUTION,
        source=URL,
        changes="Sélection de caractéristiques, ajout d’identifiants, calcul des dégâts moyens et adaptation au combat en temps réel.",
        weapons=list(weapons(doc)), spells=[], monsters=[],
    )
    for page, name, lines in sections(doc):
        text = " ".join(lines)
        if 114 <= page <= 194:
            level_school = re.match(r"(?:(\d)(?:st|nd|rd|th)-level )?([a-z]+)", text.lower())
            if not level_school or "Casting Time:" not in text[:100]:
                continue
            level, school = level_school.groups()
            data["spells"].append(record(name, page, level=int(level or 0), school=school))
        if page >= 250:
            # Le « s » de « Hit Points » est détaché sur la fiche Spy.
            hp = re.search(r"Hit Point\s*s (\d+)", text[:200])
            cr = re.search(r"Challenge (\d+(?:/\d+)?)", text)
            if hp and cr:
                data["monsters"].append(record(name, page, hp=int(hp[1]), cr=float(Fraction(cr[1]))))
    for key, count in (("weapons", 37), ("spells", 319), ("monsters", 317)):
        entries = data[key]
        entries.sort(key=lambda e: e["id"])
        keys = {e["id"] for e in entries}
        if len(entries) != count or len(keys) != count or "" in keys:
            raise ValueError(f"Extraction incomplète ou identifiants en double dans {key}")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, help="Copie locale du PDF officiel pour un import hors ligne")
    parser.add_argument("--check", action="store_true", help="Comparer au catalogue livré sans l’écraser")
    args = parser.parse_args()
    data = extract(document(args.pdf))
    out = (json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n").encode()
    if args.check:
        if OUTPUT.read_bytes() != out:
            raise SystemExit("Le catalogue livré diffère du résultat de l’import.")
        print("Catalogue identique.")
    else:
        OUTPUT.write_bytes(out)
        print(f"Catalogue écrit dans {OUTPUT}.")


if __name__ == "__main__":
    main()
