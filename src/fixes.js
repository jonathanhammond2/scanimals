// Rewrites of existing cards, matched by question text (card index stays the same, so progress marks survive).
// Answers may use "\n" line breaks; lines starting with "• " render as a bulleted list.
module.exports=[
 {q:"What is the right-of-way order between different categories converging?",
  cite:"§91.113(c)–(d)",
  q2:"Converging aircraft of different categories: who has the right-of-way? (highest to lowest)",
  a:"• Aircraft in distress: over all other air traffic (§91.113(c))\n• Balloon: over every other category\n• Glider: over airships and all powered aircraft\n• Airship: over all other powered aircraft (airplanes, rotorcraft, powered parachutes, weight-shift-control), except an aircraft towing or refueling other aircraft\n• Airplane = rotorcraft = powered parachute = weight-shift-control (trike): all on the same, lowest level. Between them, the aircraft on the right has the right-of-way.\nException: an aircraft towing or refueling other aircraft has the right-of-way over all other powered (engine-driven) aircraft, airships included. A glider tow counts; a banner tow doesn’t, because a banner isn’t an aircraft.\nPowered parachutes and trikes have engines, so they rank with airplanes, not with gliders. Hang gliders, paragliders and other Part 103 ultralights must yield to all aircraft (§103.13).",
  ref:"14 CFR §91.113(c)–(d); §103.13(a)"},
 {q:"Who has right-of-way: an airplane towing a banner (or towing/refueling another aircraft) or a normal airplane?",
  q2:"An airplane towing a glider (or refueling another aircraft) converges with another powered aircraft. Who has the right-of-way?",
  a:"The aircraft towing the glider (or refueling). An aircraft towing or refueling other aircraft has the right-of-way over all other powered (engine-driven) aircraft, including an airship. A glider is an aircraft, so a glider tow qualifies.",
  ref:"14 CFR §91.113(d)"}
];
