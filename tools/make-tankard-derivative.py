# One-off: the canonical battle tankard (assets/sprites/combat/beer-tankard.png, 1283 x 1226) is far bigger than it is drawn
# in game (about 22 px tall), so the game loads this ONE small derivative in every state (idle, swing, guard).
# Run from the repo root: python3 tools/make-tankard-derivative.py   (needs Pillow)
from PIL import Image
im = Image.open("assets/sprites/combat/beer-tankard.png").convert("RGBA")
h = 48
w = round(im.width * h / im.height)
im.resize((w, h), Image.LANCZOS).save("assets/sprites/combat/beer-tankard-game.png")
print(w, h)
