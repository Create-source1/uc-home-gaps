// The home areas the app maps. Keywords are used to match the hand-built
// Urban Company catalogue (data/catalogue.csv) to each area.
export const AREAS = [
  { id: "electric", cats: ["Electrician"], all: true, en: "Electrician (fans, switches, wiring)", hi: "बिजली का काम (पंखा, स्विच, वायरिंग)", keys: ["electric", "electrician", "fan", "switch", "wiring", "light", "mcb", "inverter"] },
  { id: "plumbing", cats: ["Plumber"], all: false, en: "Plumber (taps, flush, leaks)", hi: "प्लंबर (नल, फ्लश, लीकेज)", keys: ["tap", "flush", "leak", "pipe", "drain", "basin", "sink", "toilet", "bath", "shower", "plumber"] },
  { id: "water_motor", cats: ["Plumber"], all: false, en: "Water motor or pump", hi: "पानी की मोटर / पंप", keys: ["motor", "pump", "water tank"] },
  { id: "geyser", cats: ["AC & appliance repair"], all: false, en: "Geyser", hi: "गीज़र", keys: ["geyser", "water heater"] },
  { id: "ac", cats: ["AC & appliance repair"], all: false, en: "AC service or repair", hi: "एसी सर्विस / रिपेयर", keys: ["ac", "acs", "ac service", "foam jet"] },
  { id: "fridge", cats: ["AC & appliance repair"], all: false, en: "Fridge", hi: "फ्रिज", keys: ["fridge", "refrigerator"] },
  { id: "washing_machine", cats: ["AC & appliance repair"], all: false, en: "Washing machine", hi: "वॉशिंग मशीन", keys: ["washing machine"] },
  { id: "ro", cats: ["Water purifier"], all: true, en: "Water purifier (RO)", hi: "वॉटर प्यूरीफायर (RO)", keys: ["ro", "purifier", "water purifier"] },
  { id: "chimney", cats: ["AC & appliance repair", "Cleaning"], all: false, en: "Kitchen chimney", hi: "किचन चिमनी", keys: ["chimney", "hob"] },
  { id: "pest", cats: ["Pest control"], all: true, en: "Pest control", hi: "पेस्ट कंट्रोल", keys: ["pest", "cockroach", "termite", "bed bug", "mosquito", "rodent"] },
  { id: "carpentry", cats: ["Carpenter"], all: true, en: "Carpenter (doors, cabinets, hinges)", hi: "कारपेंटर (दरवाज़े, अलमारी, कब्ज़े)", keys: ["carpent", "hinge", "cabinet", "door", "furniture", "drawer", "wardrobe"] },
  { id: "painting", cats: ["Painting"], all: true, en: "Painting or whitewash", hi: "पेंटिंग / पुताई", keys: ["paint", "whitewash", "putty", "wall"] },
  { id: "deep_cleaning", cats: ["Cleaning"], all: true, en: "Home or kitchen deep cleaning", hi: "घर / किचन की डीप क्लीनिंग", keys: ["cleaning", "deep clean", "kitchen clean", "sofa", "carpet"] },
  { id: "bathroom_cleaning", cats: ["Cleaning"], all: false, en: "Bathroom cleaning", hi: "बाथरूम की सफ़ाई", keys: ["bathroom"] },
];

export const WHO = {
  known_person: { en: "Your usual person", hi: "आपका भरोसेमंद व्यक्ति" },
  self: { en: "You do it yourselves", hi: "आप ख़ुद करते हैं" },
  landlord_or_caretaker: { en: "Landlord or caretaker", hi: "मकान मालिक / केयरटेकर" },
  nobody: { en: "No one yet", hi: "अभी कोई नहीं" },
  not_mentioned: { en: "Not mentioned", hi: "ज़िक्र नहीं" },
};

export const areaById = Object.fromEntries(AREAS.map((a) => [a.id, a]));
