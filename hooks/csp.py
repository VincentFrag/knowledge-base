"""Ajoute une politique de sécurité du navigateur (CSP) à chaque page du site.

La CSP dit au navigateur ce que la page a le droit de charger : seuls les scripts du
site lui-même et les petits scripts du thème écrits dans la page (reconnus par leur
empreinte) peuvent s'exécuter. Un script venu d'ailleurs est bloqué.

Pourquoi c'est important ici : le site partage son adresse (vincentfrag.github.io)
avec les apps Fonte et Gamelle. Pour le navigateur, c'est un seul site, donc un script
malveillant ici pourrait lire les connexions enregistrées par ces apps.

Les empreintes sont calculées à chaque construction du site : une mise à jour du thème
ne casse donc rien.
"""

import base64
import hashlib
import re

# <script> sans src et dont le type est exécutable (pas application/json)
INLINE_SCRIPT = re.compile(r"<script(?P<attrs>(?:\s[^>]*)?)>(?P<body>.*?)</script>", re.S | re.I)
EXECUTABLE_TYPES = ("", "text/javascript", "application/javascript", "module")

POLICY = (
    "default-src 'self'; "
    "script-src 'self' {hashes}; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "img-src 'self' data:; "
    "connect-src 'self' https://api.github.com; "  # nombre d'étoiles et version du dépôt, affichés par le thème
    "worker-src 'self'; "
    "manifest-src 'self'; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "form-action 'none'; "
    "frame-src 'none'"
)


def _is_inline_executable(attrs: str) -> bool:
    if re.search(r"\ssrc\s*=", attrs, re.I):
        return False
    m = re.search(r"\stype\s*=\s*[\"']?([^\"'\s>]+)", attrs, re.I)
    return (m.group(1).lower() if m else "") in EXECUTABLE_TYPES


def _add_csp(html: str) -> str:
    if "Content-Security-Policy" in html or "<head>" not in html:
        return html
    hashes = sorted({
        "'sha256-" + base64.b64encode(hashlib.sha256(m.group("body").encode("utf-8")).digest()).decode() + "'"
        for m in INLINE_SCRIPT.finditer(html)
        if _is_inline_executable(m.group("attrs"))
    })
    meta = '<meta http-equiv="Content-Security-Policy" content="{}">'.format(POLICY.format(hashes=" ".join(hashes)).replace("  ", " "))
    # Juste après <head> : la règle s'applique à tout ce qui suit, scripts du thème compris
    return html.replace("<head>", "<head>\n    " + meta, 1)


def on_post_page(output, page, config):
    return _add_csp(output)


def on_post_template(output_content, template_name, config):
    # Pages hors Markdown, comme la page 404
    if template_name.endswith(".html"):
        return _add_csp(output_content)
    return output_content
