"""Seed the database. Fetches video metadata from YouTube Data API when YOUTUBE_API_KEY is set."""
import re
import requests
from database import SessionLocal, engine, Base
import models
from auth import hash_password
from config import settings

Base.metadata.create_all(bind=engine)

# ── YouTube helpers ───────────────────────────────────────────────────────────

def _parse_duration(iso):
    """PT1H22M14S → '1:22:14', PT28M43S → '28:43'"""
    m = re.match(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', iso or "")
    if not m:
        return "0:00"
    h, mn, s = (int(x or 0) for x in m.groups())
    return f"{h}:{mn:02d}:{s:02d}" if h else f"{mn}:{s:02d}"


def fetch_youtube_metadata(video_ids):
    """Return {youtube_id: {title, description, thumbnail_url, duration, tags}} from YouTube API."""
    if not settings.YOUTUBE_API_KEY:
        print("⚠️  YOUTUBE_API_KEY not set — using fallback titles/descriptions from stubs")
        return {}

    resp = requests.get(
        "https://www.googleapis.com/youtube/v3/videos",
        params={"part": "snippet,contentDetails", "id": ",".join(video_ids), "key": settings.YOUTUBE_API_KEY},
        timeout=10,
    )
    resp.raise_for_status()

    out = {}
    for item in resp.json().get("items", []):
        snippet = item["snippet"]
        thumbs = snippet.get("thumbnails", {})
        thumb = (thumbs.get("maxres") or thumbs.get("high") or thumbs.get("medium") or {}).get("url", "")
        yt_tags = snippet.get("tags", [])
        out[item["id"]] = {
            "title": snippet["title"],
            "description": snippet["description"][:2000],
            "thumbnail_url": thumb,
            "duration": _parse_duration(item["contentDetails"]["duration"]),
            "tags": ",".join(yt_tags[:8]) if yt_tags else None,
        }
    return out

# ── Users ─────────────────────────────────────────────────────────────────────

db = SessionLocal()

admin = models.User(
    username="admin",
    email="admin@wanderlust.dev",
    hashed_password=hash_password("admin123"),
    full_name="Alex Rivera",
    bio="Travel addict, moto-adventurer, and storyteller. 200k+ miles across 40 countries.",
    avatar_url="https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=200&h=200&fit=crop",
    is_admin=True,
)
rider = models.User(
    username="motoexplorer",
    email="moto@wanderlust.dev",
    hashed_password=hash_password("moto123"),
    full_name="Sam Chen",
    bio="Motorcycle tourer, KTM ADV rider. Currently riding solo from Patagonia to Alaska.",
    avatar_url="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop",
)
traveler = models.User(
    username="wanderlust_zoe",
    email="zoe@wanderlust.dev",
    hashed_password=hash_password("zoe123"),
    full_name="Zoe Nakamura",
    bio="Backpacker. 50 countries, 0 regrets. Budget traveler sharing honest road stories.",
    avatar_url="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
)

db.add_all([admin, rider, traveler])
db.commit()
for u in [admin, rider, traveler]:
    db.refresh(u)

# ── Video stubs ───────────────────────────────────────────────────────────────
# Only editorial fields that YouTube can't provide: youtube_id, category,
# is_featured, location, author_idx (index into [admin, rider, traveler]).
# Fallback title/description/tags are used when YOUTUBE_API_KEY is not set.

VIDEO_STUBS = [
    {
        "youtube_id": "YJW5TkmPwKs",
        "category": "riding",
        "is_featured": True,
        "location": "Ladakh, India",
        "author_idx": 0,
        "fallback_title": "Trans-Himalayan Highway: Ladakh to Manali on a Royal Enfield",
        "fallback_description": "Conquering one of the world's highest motorable roads — the Manali-Leh Highway at 5,300m. Snow-capped peaks, blue lakes, and a whole lot of mud.",
        "fallback_tags": "ladakh,himalaya,royal enfield,india,adventure",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop",
        "fallback_duration": "22:14",
    },
    {
        "youtube_id": "3yIZMByz59Y",
        "category": "riding",
        "is_featured": True,
        "location": "Karakoram Highway, Pakistan",
        "author_idx": 1,
        "fallback_title": "Riding the Karakoram Highway: Pakistan's Roof of the World",
        "fallback_description": "The KKH stretches 1,300km through some of the most dramatic mountain scenery on Earth — Hunza Valley, Khunjerab Pass, and into China.",
        "fallback_tags": "karakoram,pakistan,kkh,mountains,solo",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&h=450&fit=crop",
        "fallback_duration": "35:08",
    },
    {
        "youtube_id": "uwEkJjGJ8qM",
        "category": "riding",
        "is_featured": True,
        "location": "Morocco, North Africa",
        "author_idx": 2,
        "fallback_title": "Morocco Desert Loop: Atlas Mountains to Sahara Dunes",
        "fallback_description": "A 12-day riding circuit through Morocco's greatest hits — the High Atlas, the medina of Fès, and sleeping under a billion stars near Merzouga.",
        "fallback_tags": "morocco,sahara,atlas,desert,africa",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1489493585363-d69421e0edd3?w=800&h=450&fit=crop",
        "fallback_duration": "28:43",
    },
    {
        "youtube_id": "mRaqQjCKUgs",
        "category": "travel",
        "is_featured": True,
        "location": "Iceland",
        "author_idx": 0,
        "fallback_title": "Iceland Ring Road: 8 Days, 1,332 km of Pure Magic",
        "fallback_description": "Circumnavigating Iceland on Route 1 — waterfalls at every turn, volcanic landscapes, the Northern Lights, and a campervan that nearly died at Hverfjall.",
        "fallback_tags": "iceland,ring road,northern lights,waterfalls,europe",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&h=450&fit=crop",
        "fallback_duration": "41:22",
    },
    {
        "youtube_id": "GYYl_dYuwFY",
        "category": "riding",
        "is_featured": False,
        "location": "Vietnam",
        "author_idx": 1,
        "fallback_title": "Vietnam Coast: Hanoi to Saigon by Motorbike in 14 Days",
        "fallback_description": "The classic 'Easy Rider' route down Vietnam's spine — rice paddies, ancient ruins, mountain passes, and the chaos of Vietnamese traffic.",
        "fallback_tags": "vietnam,motorbike,southeast asia,backpacking,coast",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800&h=450&fit=crop",
        "fallback_duration": "33:57",
    },
    {
        "youtube_id": "v3Vj14O5AxE",
        "category": "riding",
        "is_featured": True,
        "location": "Patagonia, Chile",
        "author_idx": 2,
        "fallback_title": "Patagonia on Two Wheels: End of the World Highway",
        "fallback_description": "The Carretera Austral — Chile's untamed Route 7. Glaciers, fjords, condors, and gravel roads that eat tires for breakfast.",
        "fallback_tags": "patagonia,chile,carretera austral,south america,glacier",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800&h=450&fit=crop",
        "fallback_duration": "47:12",
    },
    {
        "youtube_id": "KAJce-qEk3g",
        "category": "travel",
        "is_featured": False,
        "location": "Nagano, Japan",
        "author_idx": 0,
        "fallback_title": "Japan Countryside: Hidden Villages of the Kiso Valley",
        "fallback_description": "Trading Tokyo's neon for the Nakasendo — Japan's ancient post road through the Kiso Valley and the preserved Edo-era towns of Tsumago and Magome.",
        "fallback_tags": "japan,kiso valley,nakasendo,culture,hiking",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=800&h=450&fit=crop",
        "fallback_duration": "19:38",
    },
    {
        "youtube_id": "LxqxLrp6Cu4",
        "category": "riding",
        "is_featured": False,
        "location": "Georgia, Caucasus",
        "author_idx": 1,
        "fallback_title": "Georgia (Country): Riding the Caucasus Military Highway",
        "fallback_description": "From Tbilisi into the Greater Caucasus on the iconic Georgian Military Highway — ancient fortresses, sheep crossings, and the lunar landscape of Kazbegi.",
        "fallback_tags": "georgia,caucasus,kazbegi,tbilisi,eastern europe",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=800&h=450&fit=crop",
        "fallback_duration": "26:55",
    },
    {
        "youtube_id": "rfHv2KBWmi4",
        "category": "adventure",
        "is_featured": False,
        "location": "Scottish Highlands, UK",
        "author_idx": 2,
        "fallback_title": "Scottish Highlands Backpacking: Ben Nevis to Glencoe",
        "fallback_description": "Wild camping, Munro-bagging, and whisky tasting in Scotland's western Highlands — a week traversing the West Highland Way, rain included.",
        "fallback_tags": "scotland,highlands,hiking,wild camping,whisky",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&h=450&fit=crop",
        "fallback_duration": "24:07",
    },
    {
        "youtube_id": "4ABpAW7RcTo",
        "category": "gear",
        "is_featured": False,
        "location": "Various",
        "author_idx": 0,
        "fallback_title": "Best Motorcycle Gear Under $500: Full Kit Tested in 35 Countries",
        "fallback_description": "After 8 years of adventure riding, my honest no-sponsored take on the best value helmet, jacket, gloves, and boots for touring.",
        "fallback_tags": "gear review,helmet,jacket,budget,safety",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=450&fit=crop",
        "fallback_duration": "16:42",
    },
    {
        "youtube_id": "p-mF-hVX94s",
        "category": "tips",
        "is_featured": False,
        "location": "Home Studio",
        "author_idx": 1,
        "fallback_title": "How I Plan a Motorcycle Adventure Trip: My Complete System",
        "fallback_description": "Route planning, budget, visa logistics, bike prep, packing lists, and contingency planning — my full framework for multi-month moto adventures.",
        "fallback_tags": "planning,budget,tips,beginner,adventure touring",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&h=450&fit=crop",
        "fallback_duration": "31:19",
    },
    {
        "youtube_id": "s9efDuaqlNM",
        "category": "adventure",
        "is_featured": True,
        "location": "Sahara Desert, Algeria",
        "author_idx": 2,
        "fallback_title": "Crossing the Sahara: Algeria to Niger on a Tenere 700",
        "fallback_description": "The Trans-Sahara route through Algeria — 2,000km of sand tracks, dunes, and total isolation. We nearly ran out of fuel twice. Totally worth it.",
        "fallback_tags": "sahara,algeria,africa,desert,yamaha,tenere",
        "fallback_thumbnail": "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&h=450&fit=crop",
        "fallback_duration": "52:34",
    },
]

# ── Fetch YouTube metadata ────────────────────────────────────────────────────

authors = [admin, rider, traveler]
yt_data = fetch_youtube_metadata([s["youtube_id"] for s in VIDEO_STUBS])

# ── Videos ────────────────────────────────────────────────────────────────────

video_objects = []
for i, stub in enumerate(VIDEO_STUBS):
    yt = yt_data.get(stub["youtube_id"], {})
    v = models.Video(
        youtube_id=stub["youtube_id"],
        video_url=f"https://www.youtube.com/watch?v={stub['youtube_id']}",
        title=yt.get("title") or stub["fallback_title"],
        description=yt.get("description") or stub["fallback_description"],
        thumbnail_url=yt.get("thumbnail_url") or stub["fallback_thumbnail"],
        duration=yt.get("duration") or stub["fallback_duration"],
        tags=yt.get("tags") or stub["fallback_tags"],
        category=stub["category"],
        is_featured=stub["is_featured"],
        location=stub["location"],
        author_id=authors[stub["author_idx"]].id,
        views=(i + 1) * 1247 + (i * 432),
    )
    db.add(v)
    video_objects.append(v)

db.commit()
for v in video_objects:
    db.refresh(v)

# ── Comments ──────────────────────────────────────────────────────────────────

sample_comments = [
    (0, admin.id, "This road literally changed my life. The section near Tanglang La at sunrise had me in tears."),
    (0, traveler.id, "Did you have any issues with altitude sickness? Planning this for next summer!"),
    (0, rider.id, "The Royal Enfield Himalayan is the ONLY bike for this road. Great video."),
    (1, admin.id, "KKH is on my bucket list. Was the Khunjerab pass border crossing easy for a solo rider?"),
    (1, rider.id, "Absolutely insane scenery. Hunza Valley looks like something from another planet."),
    (2, traveler.id, "Morocco is so underrated for moto travel. The desert section looks epic."),
    (2, admin.id, "Which route did you take from Marrakech? The Tizi n'Test or Tizi n'Tichka pass?"),
    (3, rider.id, "Iceland ring road is a dream. Did you catch the Northern Lights near Vík?"),
    (3, traveler.id, "41 minutes felt like 10. Best road trip video I've seen this year!"),
    (5, admin.id, "Carretera Austral made me book flights immediately. You're a menace to my savings."),
    (5, rider.id, "The ferry crossings look sketchy but beautiful. How was the gravel after Cochrane?"),
    (11, traveler.id, "Finally someone does a Sahara crossing video properly. The scale is just incomprehensible."),
]

for vid_idx, user_id, content in sample_comments:
    c = models.Comment(content=content, video_id=video_objects[vid_idx].id, author_id=user_id)
    db.add(c)

# ── Likes ─────────────────────────────────────────────────────────────────────

like_pairs = [
    (video_objects[0].id, rider.id),
    (video_objects[0].id, traveler.id),
    (video_objects[1].id, admin.id),
    (video_objects[1].id, traveler.id),
    (video_objects[2].id, admin.id),
    (video_objects[2].id, rider.id),
    (video_objects[3].id, admin.id),
    (video_objects[3].id, rider.id),
    (video_objects[3].id, traveler.id),
    (video_objects[5].id, admin.id),
    (video_objects[5].id, rider.id),
    (video_objects[5].id, traveler.id),
    (video_objects[11].id, admin.id),
    (video_objects[11].id, rider.id),
]

for vid_id, user_id in like_pairs:
    db.add(models.Like(video_id=vid_id, user_id=user_id))

db.commit()
db.close()
print("✅ Database seeded successfully!")
if yt_data:
    print(f"   YouTube metadata fetched for {len(yt_data)}/{len(VIDEO_STUBS)} videos")
print("   Admin:    admin / admin123")
print("   Rider:    motoexplorer / moto123")
print("   Traveler: wanderlust_zoe / zoe123")
