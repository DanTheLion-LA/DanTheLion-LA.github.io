#!/usr/bin/env python3
"""
Turn the generated content into the general demo on thelionsalliance.com.

build_demo.py gathers the pictures and the Wikipedia texts. This step, which it
runs at the end and which is safe to run on its own any number of times, adds
what is written by us: the ten timeline moments in four languages, and an
interface that names no museum and no product, because the visitor puts their
own name, logo and colours on it.

    python site_edition.py
"""
import json
import re
from pathlib import Path
from urllib.parse import unquote

DEMO = Path(__file__).resolve().parents[2] / "public" / "verhalentafel-demo" / "demo"
LANGS = ["nl", "en", "de", "fr"]

# id: (year, names, texts), each in the order nl, en, de, fr
MOMENTS = {
    "3200-bc": (-3200, ["Het eerste schrift", "Writing begins", "Die erste Schrift", "Les débuts de l'écriture"], [
        "In de steden van Mesopotamië drukken schrijvers tekens in natte klei. Geen verhalen, maar boekhouding: hoeveel graan er binnenkwam en wie er bier kreeg.",
        "In the cities of Mesopotamia, scribes press signs into wet clay. Not stories but bookkeeping: how much grain came in, and who was given beer.",
        "In den Städten Mesopotamiens drücken Schreiber Zeichen in feuchten Ton. Keine Geschichten, sondern Buchhaltung: wie viel Getreide hereinkam und wer Bier erhielt.",
        "Dans les villes de Mésopotamie, des scribes impriment des signes dans l'argile humide. Pas des récits, mais des comptes : le grain reçu, la bière distribuée."]),
    "776-bc": (-776, ["De eerste Olympische Spelen", "The first Olympic Games", "Die ersten Olympischen Spiele", "Les premiers Jeux olympiques"], [
        "Volgens de overlevering begint het in Olympia met één onderdeel: een hardloopwedstrijd. De winnaar is Koroibos, een kok uit Elis.",
        "By tradition it starts at Olympia with a single event: a running race. The winner is Koroibos, a cook from Elis.",
        "Der Überlieferung nach beginnt es in Olympia mit einem einzigen Wettkampf: einem Lauf. Sieger ist Koroibos, ein Koch aus Elis.",
        "Selon la tradition, tout commence à Olympie par une seule épreuve : une course à pied. Le vainqueur est Koroïbos, un cuisinier d'Élis."]),
    "221-bc": (-221, ["China wordt één rijk", "China becomes one empire", "China wird ein Reich", "La Chine devient un empire"], [
        "De koning van Qin verslaat de laatste van zijn rivalen en noemt zich de eerste keizer. Voortaan gelden overal dezelfde munten, maten en schrifttekens.",
        "The king of Qin defeats the last of his rivals and calls himself the first emperor. From now on coins, measures and written characters are the same everywhere.",
        "Der König von Qin besiegt den letzten seiner Rivalen und nennt sich Erster Kaiser. Fortan gelten überall dieselben Münzen, Maße und Schriftzeichen.",
        "Le roi de Qin vainc le dernier de ses rivaux et se proclame premier empereur. Monnaies, mesures et écriture sont désormais les mêmes partout."]),
    "79": (79, ["De Vesuvius bedelft Pompeï", "Vesuvius buries Pompeii", "Der Vesuv begräbt Pompeji", "Le Vésuve ensevelit Pompéi"], [
        "De uitbarsting bedelft Pompeï en Herculaneum onder as en puin. Eeuwen later komen de straten, de winkels en zelfs het brood weer tevoorschijn.",
        "The eruption buries Pompeii and Herculaneum under ash and debris. Centuries later the streets, the shops and even the bread come to light again.",
        "Der Ausbruch begräbt Pompeji und Herculaneum unter Asche und Geröll. Jahrhunderte später kommen Straßen, Läden und sogar das Brot wieder zum Vorschein.",
        "L'éruption ensevelit Pompéi et Herculanum sous la cendre. Des siècles plus tard, les rues, les boutiques et même le pain réapparaissent."]),
    "1088": (1088, ["De eerste universiteit", "The first university", "Die erste Universität", "La première université"], [
        "In Bologna huren studenten hun eigen docenten in om Romeins recht te leren. De universiteit die daaruit groeit, bestaat nog altijd.",
        "In Bologna, students hire their own teachers to learn Roman law. The university that grows out of it still exists.",
        "In Bologna stellen Studenten eigene Lehrer ein, um römisches Recht zu lernen. Die Universität, die daraus entsteht, gibt es noch heute.",
        "À Bologne, des étudiants engagent leurs propres maîtres pour apprendre le droit romain. L'université qui en est née existe toujours."]),
    "1440": (1440, ["Drukken met losse letters", "Printing with movable type", "Drucken mit beweglichen Lettern", "L'imprimerie à caractères mobiles"], [
        "Johannes Gutenberg giet letters van metaal die steeds opnieuw te gebruiken zijn. Een boek hoeft niet langer met de hand te worden overgeschreven.",
        "Johannes Gutenberg casts metal letters that can be used again and again. A book no longer has to be copied out by hand.",
        "Johannes Gutenberg gießt Lettern aus Metall, die sich immer wieder verwenden lassen. Ein Buch muss nicht länger von Hand abgeschrieben werden.",
        "Johannes Gutenberg fond des lettres de métal réutilisables. Un livre n'a plus besoin d'être copié à la main."]),
    "1492": (1492, ["De oversteek van Columbus", "Columbus crosses the Atlantic", "Kolumbus überquert den Atlantik", "Colomb traverse l'Atlantique"], [
        "Na vijf weken op open zee ziet de bemanning van Columbus land: een eiland in de Bahama's. Zelf denkt hij dat hij Azië heeft bereikt.",
        "After five weeks on the open sea, Columbus's crew sights land: an island in the Bahamas. He himself believes he has reached Asia.",
        "Nach fünf Wochen auf offener See sichtet die Mannschaft von Kolumbus Land: eine Insel der Bahamas. Er selbst glaubt, Asien erreicht zu haben.",
        "Après cinq semaines en haute mer, l'équipage de Colomb aperçoit la terre : une île des Bahamas. Lui-même croit avoir atteint l'Asie."]),
    "1687": (1687, ["Newton en de zwaartekracht", "Newton and gravity", "Newton und die Schwerkraft", "Newton et la gravitation"], [
        "Isaac Newton publiceert zijn Principia. Dezelfde wet die een appel laat vallen, houdt de maan in haar baan.",
        "Isaac Newton publishes his Principia. The same law that makes an apple fall keeps the moon in its orbit.",
        "Isaac Newton veröffentlicht seine Principia. Dasselbe Gesetz, das einen Apfel fallen lässt, hält den Mond auf seiner Bahn.",
        "Isaac Newton publie ses Principia. La loi qui fait tomber une pomme retient aussi la Lune sur son orbite."]),
    "1869": (1869, ["Het Suezkanaal gaat open", "The Suez Canal opens", "Der Suezkanal wird eröffnet", "L'ouverture du canal de Suez"], [
        "Na tien jaar graven zijn de Middellandse Zee en de Rode Zee verbonden. Schepen naar Azië hoeven niet meer om Afrika heen.",
        "After ten years of digging, the Mediterranean and the Red Sea are joined. Ships bound for Asia no longer have to sail around Africa.",
        "Nach zehn Jahren Grabung sind Mittelmeer und Rotes Meer verbunden. Schiffe nach Asien müssen nicht mehr um Afrika herumfahren.",
        "Après dix ans de travaux, la Méditerranée et la mer Rouge sont reliées. Les navires en route vers l'Asie n'ont plus à contourner l'Afrique."]),
    "1969": (1969, ["De eerste mensen op de maan", "The first people on the moon", "Die ersten Menschen auf dem Mond", "Les premiers hommes sur la Lune"], [
        "Neil Armstrong en Buzz Aldrin lopen ruim twee uur over de maan. Michael Collins blijft intussen alleen in de ruimte en vliegt zijn rondjes.",
        "Neil Armstrong and Buzz Aldrin walk on the moon for more than two hours. Michael Collins stays behind in orbit, alone.",
        "Neil Armstrong und Buzz Aldrin gehen mehr als zwei Stunden auf dem Mond umher. Michael Collins kreist derweil allein im All.",
        "Neil Armstrong et Buzz Aldrin marchent plus de deux heures sur la Lune. Michael Collins, lui, reste seul en orbite."]),
}

STRINGS = {
    "brand.placeholder": ["Uw logo", "Your logo", "Ihr Logo", "Votre logo"],
    "brand.venue": ["", "", "", ""],
    "home.title": ["Welkom in <em>uw museum</em>", "Welcome to <em>your museum</em>", "Willkommen in <em>Ihrem Museum</em>", "Bienvenue dans <em>votre musée</em>"],
    "home.titleNamed": ["Welkom bij <em>{name}</em>", "Welcome to <em>{name}</em>", "Willkommen bei <em>{name}</em>", "Bienvenue à <em>{name}</em>"],
    "home.lede": ["Foto's, verhalen en kaarten om zelf op te pakken. Kies een tegel om te beginnen.",
                  "Photographs, stories and maps to pick up for yourself. Choose a tile to begin.",
                  "Fotos, Geschichten und Karten zum Anfassen. Wählen Sie eine Kachel, um zu beginnen.",
                  "Des photos, des récits et des cartes à prendre en main. Choisissez une tuile pour commencer."],
    "home.footer": ["Demo van de Verhalentafel, gevuld met vrij beschikbaar materiaal", "Demo of the Story table, filled with freely available material",
                    "Demo des Erzähltischs, gefüllt mit frei verfügbarem Material", "Démo de la Table des récits, remplie de documents libres de droits"],
    "app.timeline.title": ["Tijdlijn", "Timeline", "Zeitleiste", "Chronologie"],
    "app.timeline.sub": ["Van het eerste schrift tot de maanlanding", "From the first writing to the moon landing", "Von der ersten Schrift bis zur Mondlandung", "De l'écriture à l'alunissage"],
    "app.photos.sub": ["Oorlog, landbouw, vervoer: blader door de albums", "War, farming, transport: leaf through the albums", "Krieg, Landwirtschaft, Verkehr: in Alben blättern", "Guerre, agriculture, transports : feuilletez les albums"],
    "app.people.sub": ["Tien vorsten uit vier werelddelen", "Ten rulers from four continents", "Zehn Herrscher aus vier Erdteilen", "Dix souverains de quatre continents"],
    "app.people.lede": ["Tik op iemand om zijn of haar verhaal te lezen.", "Tap someone to read their story.", "Tippen Sie auf eine Person, um ihre Geschichte zu lesen.", "Touchez une personne pour lire son histoire."],
}


def main():
    path = DEMO / "manifest.json"
    manifest = json.loads(path.read_text(encoding="utf8"))
    for comp in manifest["components"]:
        if comp["id"] == "tijdlijn":
            for e in comp["entries"]:
                year, names, texts = MOMENTS[e["id"]]
                e["year"], e["name"], e["text"] = year, dict(zip(LANGS, names)), dict(zip(LANGS, texts))
                e["title"] = names[0]
                e.pop("thumbnail", None)            # the plate is drawn by hub.js from name + first photo
                for item in e["items"]:
                    item["caption"] = e["name"]
        if comp["id"] == "personen":
            for p in comp["collection"]:            # the reign is already shown as the period
                p.pop("facts", None)                # empire and reign, in English only
                p["subtitle"] = {k: re.split(r"\s+·\s+r\.", v)[0] for k, v in p["subtitle"].items()}
                for item in p["items"]:
                    if isinstance(item.get("caption"), dict):
                        item["caption"] = {k: unquote(v) for k, v in item["caption"].items()}
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf8")

    path = DEMO / "strings.json"
    strings = json.loads(path.read_text(encoding="utf8"))
    for key, values in STRINGS.items():
        for lang, value in zip(LANGS, values):
            strings[lang][key] = value
    path.write_text(json.dumps(strings, ensure_ascii=False, indent=1), encoding="utf8")


if __name__ == "__main__":
    main()
