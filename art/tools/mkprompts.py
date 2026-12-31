# 그림 지시문을 art/prompt/{이름}.txt 로 만든다. 사용: python art/tools/mkprompts.py
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = 'one flat solid pure green colour (#00FF00) only, like a chroma key screen'
M = 'one flat solid pure magenta colour (#FF00FF) only, like a chroma key screen'
def hero(desc, key='g'):
    bg, no = (G, 'green') if key == 'g' else (M, 'magenta, pink or purple')
    return ('Create an image. Anime-style full-body character illustration for a Korean mobile collection RPG, official key-art quality: '
            'clean confident line art, polished cel shading with soft gradients, luminous detailed eyes, glossy hair highlights, intricate layered costume '
            'with small accessories, bright cheerful palette, slim proportions about 6.5 heads tall. ' + desc +
            ' Full body from head to toe, standing in a lively pose, three-quarter view facing slightly right, the whole figure and every held item inside the frame '
            'with a clear margin on all sides, feet visible, nothing touching the image edges. Portrait orientation, 2:3 aspect ratio. '
            f'Background: {bg}: no gradient, no scenery, no floor, no cast shadow, no glow or particles outside the character, no text, no logo, no watermark, no border. '
            f'Only one character. Do not use {no} anywhere on the character. Tasteful, modest outfit.')
def enemy(desc, boss=False):
    return ('Create an image. Anime-style fantasy game monster illustration for a Korean mobile collection RPG, official quality: clean line art, polished cel shading, '
            'bright readable colours, ' + ('huge imposing boss monster, dramatic but not gory. ' if boss else 'cute but menacing small enemy. ') + desc +
            ' The whole creature inside the frame with a clear margin on all sides, facing left (looking toward the left side of the image), centred. Square 1:1 aspect ratio. '
            f'Background: {G}: no gradient, no scenery, no floor, no cast shadow, no glow or particles outside the creature, no text, no logo, no watermark, no border. '
            'Only one creature. Do not use green anywhere on the creature.')
def bg(desc):
    return ('Create an image. Anime-style fantasy game background illustration for a Korean mobile collection RPG, official quality, painterly but clean, bright and airy, '
            'rich depth with soft atmospheric perspective. ' + desc +
            ' No characters, no people, no creatures, no text, no logo, no UI, no watermark, no border. Ultra-wide landscape, 21:9 aspect ratio.')
P = {
 'aria': hero('Character: Aria, the Helmsman of Dawn, a brave and cheerful young airship captain. Long platinum-blonde hair with one side braid and a small star hairpin, sky-blue eyes, confident smile. White and navy navigator coat with gold trim and a short cape, pleated skirt, white gloves, long boots, a compass pendant. She holds a slim rapier whose guard is a small glowing golden star lantern.'),
 'noct': hero('Character: Noctia, the Witch of the Night Fog, a calm and mysterious young witch with a faint knowing smile. Very long straight black hair with violet inner colour, violet eyes, a large pointed witch hat decorated with a crescent moon and tiny stars. Dark navy and purple layered dress with silver constellation embroidery, a sheer shawl, black tights, heeled ankle boots. A violet star-lantern orb floats just above her open palm.'),
 'marin': hero('Character: Marin, Shrine Maiden of the Coral Waves, a gentle smiling young priestess. Long wavy deep navy-blue hair worn loose down her back with one thin side braid, a coral-branch hair ornament and small pearl pins, sea-green eyes (no twin tails, no pigtails, hair is dark blue and not teal or aqua). White and sea-blue shrine-maiden style dress with a sailor collar, wide sleeves with a wave pattern, coral and pearl accessories, ribbon sandals. She holds a crystal bell staff with ribbons of clear water swirling closely around it.'),
 'flare': hero('Character: Flare, the Flame Gunner, an energetic tomboy with a big grin. Short messy scarlet hair, amber eyes, brass goggles pushed up on her forehead. Cropped red and cream engineer jacket, shorts with a tool belt, fingerless gloves, sturdy boots. She carries a big brass flare cannon on her shoulder with a few ember sparks at its muzzle.'),
 'sylph': hero('Character: Sylph, Scout of the Wind Road, a light-footed cheerful scout. Mint-teal hair in a high ponytail with a feather hair clip, emerald eyes. Short hooded cloak in white and teal, light leather armour, shorts, long boots with small wing ornaments. She holds a recurve bow and a feathered arrow.', 'm'),
 'brina': hero('Character: Brina, the Glacier Shield, a calm stoic guardian. Short silver-blue bob hair, ice-blue eyes, serious gentle face. Heavy navy and white armoured long coat with a fur collar, steel gauntlets, armoured boots. She holds a huge anchor-shaped tower shield edged with frost crystals.'),
 'luce': hero('Character: Luce, the Lighthouse Keeper, a warm kind girl with a soft smile. Honey-blonde hair in two long braids, golden eyes, a white beret. Cream and gold keeper cape over a white dress, a leather satchel, short boots. She raises a staff topped with a large ornate lighthouse lantern shining warm light.'),
 'ember': hero('Character: Ember, the Cinder Swordswoman, a cool confident duelist with a smirk. Long dark crimson hair in a high ponytail, red eyes. Black and crimson pirate-style long coat with gold buttons, white cravat, fitted trousers, tall boots. She holds a curved saber with a faint cinder glow along the blade, her other hand on her hip.'),
 'mimi': hero('Character: Mimi, the Deck Cook, a small cheerful girl beaming with joy. Orange hair in two round buns, big brown eyes, a chef hat with a star pin. White apron over an orange sailor dress, striped socks, round shoes. She holds a big frying pan in one hand and a ladle in the other.'),
 'tori': hero('Character: Tori, the Mast Lookout, a sporty bright girl giving a salute. Short chestnut hair with a green feather ornament, green eyes. White and leaf-green sailor-style lookout uniform with a scarf, shorts, a spyglass on her belt, short boots. She holds a long spear with a small pennant.', 'm'),
 'nemo': hero('Character: Nemo, the Diving Mechanic, a sleepy-eyed genius girl. Navy-blue bob hair with a wrench hairpin, cyan eyes. Oversized navy and yellow diving jacket, a brass diving helmet hanging on her back, a tool pouch, short boots. She holds a big wrench-shaped magic staff with a few water bubbles close around its head.'),
 'pico': hero('Character: Pico, Scribe of the Star Charts, a shy bookish girl. Fluffy pink short bob hair with a star clip, round glasses, purple eyes. White and pink scholar capelet coat with gold constellation patterns, pleated skirt, loafers. She hugs a huge star-chart tome, with a quill pen tucked behind her ear.'),
 'kuro': hero('Character: Kuro, the Shadow Sailor, a mischievous cat-like girl with a fanged grin. Short black hair, golden cat-like eyes, a black cat-ear hooded jacket with the hood up. Dark purple and black sailor outfit with shorts, striped thigh-high socks, light boots. She holds twin short daggers in a ready stance.'),
 'dona': hero('Character: Dona, the Cargo Guardian, a strong dependable big-sister type with a broad smile. Brown hair in two thick braids, green eyes, a bandana. Sleeveless workwear top, a leaf-green jacket tied around her waist, cargo trousers, heavy gloves and boots. She carries a giant reinforced cargo-crate shield on one arm and a wooden mallet in the other hand.', 'm'),
 'yoru': hero('Character: Yoru, Lantern Keeper of the Night Boat, a quiet dreamy girl. Long lavender hair with a side ponytail, sleepy indigo eyes. Dark blue hooded poncho with small star patterns, shorts, lace-up boots. She holds a crossbow fitted with a small glowing lantern.'),
 'fogling': enemy('A small round blob of dark violet night fog with two glowing yellow eyes, a wispy tail, and a tiny cracked lantern perched on its head.'),
 'fogbat': enemy('A bat made of violet mist with tattered wings and one big glowing yellow eye, clutching a small stolen lantern in its feet.'),
 'foghound': enemy('A wolf formed from swirling dark-blue and violet fog, glowing yellow eyes, snarling, a chain collar with a cracked lantern.'),
 'fogknight': enemy('A hollow rusted suit of armour animated by violet fog leaking from its joints, glowing yellow eyes inside the helmet, holding a rusty sword and a dented shield.'),
 'fogmage': enemy('A small hooded lantern thief: a cloaked wisp figure with a mischievous glowing grin, a crooked staff, and a sack full of stolen glowing lanterns on its back.'),
 'fogcrab': enemy('A big reef crab with red-orange shell covered in coral and barnacles, violet fog seeping from under the shell, glowing yellow eyes, large raised claws.'),
 'boss_kraken': enemy('The Fog Kraken: a giant octopus-like sea monster made of dark violet fog and ink, many curling tentacles gripping broken ship lanterns, one huge glowing yellow eye.', True),
 'boss_wraith': enemy('The Night Fog Captain: a tall spectral ghost captain in a tattered dark admiral coat and tricorn hat, face hidden in shadow with two glowing eyes, lower body dissolving into violet fog, holding a huge dark lantern and a cutlass.', True),
 'boss_dragon': enemy('The Storm Wyvern: a sleek blue-grey dragon with wide wings, pale lightning crackling along its wings and horns, fierce glowing yellow eyes, roaring.', True),
 'bg_lobby': bg('The open deck of a white and gold fantasy airship sailing through a bright blue sky sea in warm morning sunlight. Wooden deck across the lower part, railings, ropes and part of a furled sail at the far left and right edges, big fluffy clouds and distant floating islands with lighthouses. A wide clear open space in the centre of the deck.'),
 'bg_gacha': bg('Inside a bright celestial observatory shrine: one huge ornate golden star lantern hangs in the centre under a glass dome that shows a starry dawn sky, polished marble floor, slender pillars, soft sparkles, blue, white and gold palette, symmetrical composition.'),
 'bg_world': bg('A bird\'s-eye view illustrated sky-sea map: three distinct floating islands spaced evenly left, centre and right over a sea of bright clouds (a harbour town island at dawn on the left, a coral ruins island with turquoise water in the centre, a storm citadel island with dark clouds on the right), with faint dotted sailing routes between them. Bright storybook map style.'),
 'bg_battle1': bg('A sunny harbour island at dawn seen from the side: a grassy cliff-top meadow with a stone path, a white harbour town and a tall lighthouse in the distance, blue sky and clouds. A flat open ground runs across the whole lower third like a battle stage.'),
 'bg_battle2': bg('A coral ruins island seen from the side: ancient white stone arches and pillars overgrown with pink and orange coral, shallow turquoise water, sunbeams through the mist. A flat open sandy ground runs across the whole lower third like a battle stage.'),
 'bg_battle3': bg('A storm citadel island seen from the side: a grand stone fortress bridge high in the sky, dramatic storm clouds with shafts of golden light breaking through, far-away lightning, torn banners. A flat open stone floor runs across the whole lower third like a battle stage. Still bright enough to read clearly.'),
}
os.makedirs(R + '/prompt', exist_ok=True)
for k, v in P.items():
    assert v.isascii(), k      # Gemini 입력란에 그대로 치므로 영문·기호만
    open(f'{R}/prompt/{k}.txt', 'w', encoding='utf-8').write(v)
print(len(P), '개 저장'); print('최대 길이', max(len(v) for v in P.values()))
